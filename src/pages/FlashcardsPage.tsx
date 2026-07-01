import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  collection, query, where, getDocs, addDoc, updateDoc, deleteDoc,
  doc, serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/stores';
import { Plus, Sparkles, ChevronRight, ChevronLeft, Check, X, RotateCcw, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, TextArea, Select } from '@/components/ui/Input';
import { Badge, EmptyState, Skeleton, ProgressBar } from '@/components/ui';
import { generateFlashcards } from '@/lib/gemini';
import { calculateNextReview } from '@/utils/helpers';
import type { FlashcardDeck, Flashcard } from '@/types';
import { SUBJECT_LIST, SUBJECT_COLORS } from '@/types';
import toast from 'react-hot-toast';

type StudyMode = 'browse' | 'study';

export const FlashcardsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [decks, setDecks]       = useState<FlashcardDeck[]>([]);
  const [activeDeck, setActiveDeck] = useState<FlashcardDeck | null>(null);
  const [cards, setCards]       = useState<Flashcard[]>([]);
  const [mode, setMode]         = useState<StudyMode>('browse');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped]   = useState(false);
  const [loading, setLoading]   = useState(true);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [deckModal, setDeckModal] = useState(false);
  const [cardModal, setCardModal] = useState(false);
  const [aiModal, setAiModal]   = useState(false);
  const [aiTopic, setAiTopic]   = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const uid = profile?.uid;

  const [deckForm, setDeckForm] = useState({ title: '', subject: '', color: '#F48FB1' });
  const [cardForm, setCardForm] = useState({ front: '', back: '' });

  const loadDecks = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'flashcardDecks'), where('userId', '==', uid)));
      setDecks(snap.docs.map(d => ({ id: d.id, ...d.data() } as FlashcardDeck)));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [uid]);

  useEffect(() => { loadDecks(); }, [loadDecks]);

  const loadCards = async (deck: FlashcardDeck) => {
    setActiveDeck(deck);
    setCardsLoading(true);
    setMode('browse');
    try {
      const snap = await getDocs(query(collection(db, 'flashcards'), where('deckId', '==', deck.id)));
      setCards(snap.docs.map(d => ({ id: d.id, ...d.data() } as Flashcard)));
    } catch (err) { console.error(err); }
    finally { setCardsLoading(false); }
  };

  const createDeck = async () => {
    if (!uid || !deckForm.title.trim()) return;
    const data = {
      userId: uid, title: deckForm.title, subject: deckForm.subject, color: deckForm.color,
      cardCount: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'flashcardDecks'), data);
    const newDeck = { id: ref.id, ...data, cardCount: 0, createdAt: new Date(), updatedAt: new Date() } as FlashcardDeck;
    setDecks(prev => [newDeck, ...prev]);
    setDeckModal(false);
    setDeckForm({ title: '', subject: '', color: '#F48FB1' });
    toast.success('Deck created! 🃏');
  };

  const addCard = async () => {
    if (!uid || !activeDeck || !cardForm.front.trim() || !cardForm.back.trim()) return;
    const data = {
      deckId: activeDeck.id, userId: uid,
      front: cardForm.front, back: cardForm.back,
      difficulty: 0, nextReview: new Date(), interval: 1, repetitions: 0, easeFactor: 2.5,
    };
    const ref = await addDoc(collection(db, 'flashcards'), data);
    const newCard = { id: ref.id, ...data, nextReview: new Date() } as Flashcard;
    setCards(prev => [...prev, newCard]);
    await updateDoc(doc(db, 'flashcardDecks', activeDeck.id), { cardCount: cards.length + 1 });
    setCardModal(false);
    setCardForm({ front: '', back: '' });
    toast.success('Card added!');
  };

  const generateAI = async () => {
    if (!aiTopic.trim() || !activeDeck || !uid) return;
    setAiLoading(true);
    try {
      const generated = await generateFlashcards(aiTopic);
      const newCards: Flashcard[] = [];
      for (const c of generated) {
        const data = {
          deckId: activeDeck.id, userId: uid,
          front: c.front, back: c.back,
          difficulty: 0, nextReview: new Date(), interval: 1, repetitions: 0, easeFactor: 2.5,
        };
        const ref = await addDoc(collection(db, 'flashcards'), data);
        newCards.push({ id: ref.id, ...data } as Flashcard);
      }
      setCards(prev => [...prev, ...newCards]);
      await updateDoc(doc(db, 'flashcardDecks', activeDeck.id), { cardCount: cards.length + newCards.length });
      setAiModal(false);
      setAiTopic('');
      toast.success(`${newCards.length} AI flashcards created! 🤖`);
    } catch { toast.error('AI generation failed'); }
    finally { setAiLoading(false); }
  };

  const rateCard = async (difficulty: 0 | 1 | 2 | 3 | 4) => {
    const card = cards[currentIdx];
    if (!card) return;
    const { interval, repetitions, easeFactor, nextReview } = calculateNextReview(
      difficulty, card.repetitions, card.interval, card.easeFactor
    );
    await updateDoc(doc(db, 'flashcards', card.id), { difficulty, interval, repetitions, easeFactor, nextReview });
    setCards(prev => prev.map(c => c.id === card.id ? { ...c, difficulty, interval, repetitions, easeFactor, nextReview } : c));
    if (currentIdx < cards.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setFlipped(false);
    } else {
      setMode('browse');
      toast.success('Session complete! 🎉');
    }
  };

  const currentCard = cards[currentIdx];
  const progress = cards.length > 0 ? ((currentIdx) / cards.length) * 100 : 0;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-gray-800 dark:text-gray-100">🃏 Smart Flashcards</h1>
          <p className="text-sm text-gray-500">{decks.length} decks · Spaced repetition powered</p>
        </div>
        <Button onClick={() => setDeckModal(true)} icon={<Plus size={16} />}>New Deck</Button>
      </motion.div>

      {/* Deck List or Card View */}
      {!activeDeck ? (
        // Deck Grid
        loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => <Skeleton key={i} className="h-36 rounded-3xl" />)}
          </div>
        ) : decks.length === 0 ? (
          <EmptyState icon="🃏" title="No flashcard decks" message="Create your first deck to start studying!"
            action={<Button onClick={() => setDeckModal(true)} icon={<Plus size={16} />}>Create Deck</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {decks.map((deck, i) => (
              <motion.div key={deck.id}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                onClick={() => loadCards(deck)}
                className="glass-card rounded-3xl p-5 cursor-pointer hover:shadow-pink hover:-translate-y-1 transition-all"
              >
                <div className="w-12 h-12 rounded-2xl mb-3 flex items-center justify-center text-2xl"
                  style={{ background: `${deck.color}20` }}>
                  🃏
                </div>
                <h3 className="font-display font-bold text-gray-800 dark:text-gray-100 mb-1">{deck.title}</h3>
                {deck.subject && <Badge color={SUBJECT_COLORS[deck.subject] || '#F48FB1'} variant="soft">{deck.subject}</Badge>}
                <p className="text-sm text-gray-400 mt-2">{deck.cardCount} cards</p>
              </motion.div>
            ))}
          </div>
        )
      ) : (
        // Card View
        <div>
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 mb-5">
            <button onClick={() => { setActiveDeck(null); setCards([]); setMode('browse'); }} className="text-pink-500 hover:text-pink-600 font-medium text-sm">All Decks</button>
            <span className="text-gray-300">/</span>
            <span className="text-gray-700 dark:text-gray-200 font-semibold text-sm">{activeDeck.title}</span>
          </div>

          <div className="flex items-center justify-between mb-5">
            <div className="text-sm text-gray-500">{cards.length} cards</div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" icon={<Sparkles size={14} />} onClick={() => setAiModal(true)}>AI Generate</Button>
              <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => setCardModal(true)}>Add Card</Button>
              {cards.length > 0 && (
                <Button size="sm" onClick={() => { setMode('study'); setCurrentIdx(0); setFlipped(false); }}>
                  Study Now 📖
                </Button>
              )}
            </div>
          </div>

          {mode === 'study' && currentCard ? (
            // Study Mode
            <div className="max-w-lg mx-auto">
              <div className="mb-5">
                <div className="flex justify-between text-sm text-gray-400 mb-2">
                  <span>Card {currentIdx + 1} of {cards.length}</span>
                  <button onClick={() => { setMode('browse'); setCurrentIdx(0); }}><X size={16} /></button>
                </div>
                <ProgressBar value={progress} color="#F48FB1" height="normal" />
              </div>

              {/* Flashcard */}
              <div className="flashcard-container h-64 mb-6" style={{ height: 260 }}>
                <div className={`flashcard-inner ${flipped ? 'flipped' : ''}`} style={{ height: '100%' }}>
                  <div className="flashcard-front glass-card flex items-center justify-center p-8 cursor-pointer text-center" onClick={() => setFlipped(true)}>
                    <div>
                      <div className="text-xs text-pink-400 font-semibold uppercase tracking-wide mb-3">Question</div>
                      <p className="text-lg font-display font-semibold text-gray-800 dark:text-gray-100">{currentCard.front}</p>
                      {!flipped && <p className="text-xs text-gray-400 mt-6">Tap to reveal answer</p>}
                    </div>
                  </div>
                  <div className="flashcard-back bg-gradient-to-br from-pink-50 to-lavender-50 dark:from-pink-900/20 dark:to-lavender-900/20 border border-pink-200/30 dark:border-pink-700/20 flex items-center justify-center p-8 cursor-pointer text-center" onClick={() => setFlipped(false)}>
                    <div>
                      <div className="text-xs text-lavender-400 dark:text-lavender-300 font-semibold uppercase tracking-wide mb-3">Answer</div>
                      <p className="text-lg font-display font-semibold text-gray-800 dark:text-gray-100">{currentCard.back}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rating */}
              {flipped && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-4 gap-2">
                  {[
                    { label: '😓 Hard',   val: 1 as const, color: 'from-red-400 to-red-500' },
                    { label: '🤔 Medium', val: 2 as const, color: 'from-orange-400 to-orange-500' },
                    { label: '😊 Easy',   val: 3 as const, color: 'from-green-400 to-green-500' },
                    { label: '🌟 Perfect',val: 4 as const, color: 'from-pink-400 to-lavender-400' },
                  ].map(({ label, val, color }) => (
                    <button key={val} onClick={() => rateCard(val)}
                      className={`bg-gradient-to-r ${color} text-white text-xs font-semibold py-2.5 rounded-2xl hover:opacity-90 transition-opacity`}
                    >{label}</button>
                  ))}
                </motion.div>
              )}
            </div>
          ) : (
            // Browse Mode
            cardsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-3xl" />)}
              </div>
            ) : cards.length === 0 ? (
              <EmptyState icon="✨" title="No cards yet"
                message="Add cards manually or let AI generate them from a topic"
                action={<div className="flex gap-2"><Button variant="secondary" icon={<Sparkles size={14} />} onClick={() => setAiModal(true)}>AI Generate</Button><Button icon={<Plus size={14} />} onClick={() => setCardModal(true)}>Add Card</Button></div>}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {cards.map((card, i) => (
                  <motion.div key={card.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                    className="glass-card rounded-3xl p-4">
                    <div className="text-xs text-pink-400 font-semibold mb-1">FRONT</div>
                    <div className="font-medium text-gray-800 dark:text-gray-100 text-sm mb-3">{card.front}</div>
                    <div className="text-xs text-lavender-400 dark:text-lavender-300 font-semibold mb-1">BACK</div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">{card.back}</div>
                  </motion.div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      {/* Create Deck Modal */}
      <Modal isOpen={deckModal} onClose={() => setDeckModal(false)} title="Create New Deck">
        <div className="space-y-4">
          <Input label="Deck Title" placeholder="e.g., Biology Chapter 5" value={deckForm.title} onChange={e => setDeckForm(p => ({ ...p, title: e.target.value }))} />
          <Select label="Subject" options={[{ value: '', label: 'No Subject' }, ...SUBJECT_LIST.map(s => ({ value: s, label: s }))]}
            value={deckForm.subject} onChange={e => setDeckForm(p => ({ ...p, subject: e.target.value }))} />
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setDeckModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={createDeck} disabled={!deckForm.title.trim()}>Create Deck</Button>
          </div>
        </div>
      </Modal>

      {/* Add Card Modal */}
      <Modal isOpen={cardModal} onClose={() => setCardModal(false)} title="Add Flashcard">
        <div className="space-y-4">
          <TextArea label="Front (Question)" placeholder="Enter question..." rows={3} value={cardForm.front} onChange={e => setCardForm(p => ({ ...p, front: e.target.value }))} />
          <TextArea label="Back (Answer)" placeholder="Enter answer..." rows={3} value={cardForm.back} onChange={e => setCardForm(p => ({ ...p, back: e.target.value }))} />
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setCardModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={addCard} disabled={!cardForm.front.trim() || !cardForm.back.trim()}>Add Card</Button>
          </div>
        </div>
      </Modal>

      {/* AI Generate Modal */}
      <Modal isOpen={aiModal} onClose={() => setAiModal(false)} title="AI Generate Flashcards">
        <div className="space-y-4">
          <TextArea label="Topic or Content" placeholder="Paste text or enter a topic (e.g., 'Photosynthesis process')..." rows={5} value={aiTopic} onChange={e => setAiTopic(e.target.value)} />
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setAiModal(false)}>Cancel</Button>
            <Button className="flex-1" loading={aiLoading} onClick={generateAI} icon={<Sparkles size={14} />}>
              Generate Cards 🤖
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

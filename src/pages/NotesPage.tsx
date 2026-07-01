import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { Link as TipTapLink } from '@tiptap/extension-link';
import {
  collection, query, where, getDocs, addDoc, updateDoc, deleteDoc,
  doc, serverTimestamp, orderBy, Timestamp,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { useAuthStore } from '@/stores';
import {
  Plus, Search, Star, StarOff, Trash2, FolderOpen, Tag,
  Sparkles, X, FileText, Bold, Italic, UnderlineIcon,
  List, ListOrdered, Quote, Heading1, Heading2, Paperclip, Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge, EmptyState, Skeleton, Spinner } from '@/components/ui';
import {
  summarizeNote, generateQuestions, generateMCQs,
  generateFlashcards, explainTopic, translateNote,
} from '@/lib/gemini';
import { formatRelative, wordCount, truncate } from '@/utils/helpers';
import type { Note } from '@/types';
import { SUBJECT_LIST, SUBJECT_COLORS } from '@/types';
import toast from 'react-hot-toast';

const AI_ACTIONS = [
  { key: 'summarize', label: '📋 Summarize',         icon: '📋' },
  { key: 'questions', label: '❓ Generate Questions', icon: '❓' },
  { key: 'mcqs',      label: '🧠 Create MCQs',       icon: '🧠' },
  { key: 'flashcards',label: '🃏 Make Flashcards',   icon: '🃏' },
  { key: 'explain',   label: '💡 Explain Topic',     icon: '💡' },
];

const EditorToolbar: React.FC<{ editor: any }> = ({ editor }) => {
  if (!editor) return null;
  const btn = (action: () => void, active: boolean, icon: React.ReactNode, label: string) => (
    <button onClick={action} title={label}
      className={`p-1.5 rounded-lg transition-colors ${active ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-300' : 'text-gray-500 hover:bg-pink-50 dark:hover:bg-white/10'}`}
    >{icon}</button>
  );
  return (
    <div className="flex flex-wrap gap-0.5 p-2 border-b border-pink-100/50 dark:border-white/5">
      {btn(() => editor.chain().focus().toggleBold().run(),          editor.isActive('bold'),          <Bold size={15}/>,           'Bold')}
      {btn(() => editor.chain().focus().toggleItalic().run(),        editor.isActive('italic'),        <Italic size={15}/>,         'Italic')}
      {btn(() => editor.chain().focus().toggleUnderline().run(),     editor.isActive('underline'),     <UnderlineIcon size={15}/>,  'Underline')}
      {btn(() => editor.chain().focus().toggleHeading({ level:1 }).run(), editor.isActive('heading',{level:1}), <Heading1 size={15}/>, 'H1')}
      {btn(() => editor.chain().focus().toggleHeading({ level:2 }).run(), editor.isActive('heading',{level:2}), <Heading2 size={15}/>, 'H2')}
      {btn(() => editor.chain().focus().toggleBulletList().run(),    editor.isActive('bulletList'),    <List size={15}/>,           'Bullet List')}
      {btn(() => editor.chain().focus().toggleOrderedList().run(),   editor.isActive('orderedList'),   <ListOrdered size={15}/>,    'Ordered List')}
      {btn(() => editor.chain().focus().toggleBlockquote().run(),    editor.isActive('blockquote'),    <Quote size={15}/>,          'Quote')}
      {btn(() => editor.chain().focus().toggleCodeBlock().run(),     editor.isActive('codeBlock'),     <FileText size={15}/>,       'Code')}
    </div>
  );
};

export const NotesPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [notes, setNotes]               = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [search, setSearch]             = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [loading, setLoading]           = useState(true);
  const [aiOutput, setAiOutput]         = useState('');
  const [aiLoading, setAiLoading]       = useState(false);
  const [aiPanelOpen, setAiPanelOpen]   = useState(false);
  const [uploading, setUploading]       = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const uid = profile?.uid;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({ placeholder: 'Start writing your notes here...' }),
      TipTapLink.configure({ openOnClick: false }),
    ],
    content: selectedNote?.content || '',
    onUpdate: ({ editor }) => {
      if (selectedNote) autoSave(editor.getHTML());
    },
  });

  const autoSave = (html: string) => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      if (!selectedNote) return;
      await updateDoc(doc(db, 'notes', selectedNote.id), {
        content:   html,
        wordCount: wordCount(html),
        updatedAt: serverTimestamp(),
      });
      setNotes(prev => prev.map(n => n.id === selectedNote.id ? { ...n, content: html } : n));
    }, 1500);
  };

  const loadNotes = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'notes'), where('userId', '==', uid), orderBy('updatedAt', 'desc'))
      );
      setNotes(snap.docs.map(d => ({ id: d.id, ...d.data() } as Note)));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [uid]);

  useEffect(() => { loadNotes(); }, [loadNotes]);

  useEffect(() => {
    if (editor && selectedNote) {
      editor.commands.setContent(selectedNote.content || '');
    }
  }, [selectedNote?.id]);

  const createNote = async () => {
    if (!uid || !newNoteTitle.trim()) return;
    try {
      const docRef = await addDoc(collection(db, 'notes'), {
        userId:      uid,
        title:       newNoteTitle.trim(),
        content:     '',
        subject:     filterSubject || '',
        tags:        [],
        isFavorite:  false,
        attachments: [],
        wordCount:   0,
        createdAt:   serverTimestamp(),
        updatedAt:   serverTimestamp(),
      });
      const newNote: Note = {
        id: docRef.id, userId: uid, title: newNoteTitle.trim(), content: '',
        subject: filterSubject || '', tags: [], isFavorite: false, attachments: [],
        wordCount: 0, createdAt: new Date(), updatedAt: new Date(),
      };
      setNotes(prev => [newNote, ...prev]);
      setSelectedNote(newNote);
      setNewNoteTitle('');
      toast.success('Note created! 📝');
    } catch (err) { toast.error('Failed to create note'); }
  };

  const toggleFavorite = async (note: Note) => {
    await updateDoc(doc(db, 'notes', note.id), { isFavorite: !note.isFavorite });
    setNotes(prev => prev.map(n => n.id === note.id ? { ...n, isFavorite: !n.isFavorite } : n));
  };

  const deleteNote = async (id: string) => {
    await deleteDoc(doc(db, 'notes', id));
    setNotes(prev => prev.filter(n => n.id !== id));
    if (selectedNote?.id === id) setSelectedNote(null);
    toast.success('Note deleted');
  };

  const updateTitle = async (title: string) => {
    if (!selectedNote) return;
    await updateDoc(doc(db, 'notes', selectedNote.id), { title });
    setNotes(prev => prev.map(n => n.id === selectedNote.id ? { ...n, title } : n));
    setSelectedNote(prev => prev ? { ...prev, title } : prev);
  };

  const handleAI = async (action: string) => {
    if (!selectedNote) return;
    const content = editor?.getHTML() || selectedNote.content;
    if (!content.trim() || content === '<p></p>') {
      toast.error('Note is empty! Write something first.');
      return;
    }
    setAiLoading(true);
    setAiOutput('');
    setAiPanelOpen(true);
    try {
      let result = '';
      if (action === 'summarize') result = await summarizeNote(content);
      else if (action === 'questions') result = await generateQuestions(content);
      else if (action === 'mcqs') {
        const mcqs = await generateMCQs(content);
        result = mcqs.map((q, i) => `**Q${i+1}.** ${q.question}\n${q.options.map((o, j) => `${['A','B','C','D'][j]}. ${o}`).join('\n')}\n✅ Answer: ${['A','B','C','D'][q.correct]}\n💡 ${q.explanation}`).join('\n\n---\n\n');
      }
      else if (action === 'flashcards') {
        const cards = await generateFlashcards(content);
        result = cards.map((c, i) => `**Card ${i+1}**\n🔹 Front: ${c.front}\n🔸 Back: ${c.back}`).join('\n\n');
      }
      else if (action === 'explain') result = await explainTopic(selectedNote.title);
      setAiOutput(result);
    } catch (err) { toast.error('AI request failed. Check your API key.'); }
    finally { setAiLoading(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedNote || !uid) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `notes/${uid}/${selectedNote.id}/${file.name}`);
      const task = uploadBytesResumable(storageRef, file);
      await new Promise<void>((resolve, reject) => { task.on('state_changed', null, reject, resolve); });
      const url = await getDownloadURL(storageRef);
      const attachment = { id: Date.now().toString(), name: file.name, url, type: file.type, size: file.size };
      const updatedAttachments = [...(selectedNote.attachments || []), attachment];
      await updateDoc(doc(db, 'notes', selectedNote.id), { attachments: updatedAttachments });
      setSelectedNote(prev => prev ? { ...prev, attachments: updatedAttachments } : prev);
      toast.success('File attached! 📎');
    } catch (err) { toast.error('Upload failed'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const filtered = notes.filter(n => {
    const matchSearch = n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase());
    const matchSubject = !filterSubject || n.subject === filterSubject;
    return matchSearch && matchSubject;
  });

  return (
    <div className="h-[calc(100vh-64px)] flex overflow-hidden">
      {/* Notes List Sidebar */}
      <motion.div
        className="w-72 flex-shrink-0 border-r border-pink-100/50 dark:border-white/5 flex flex-col bg-pink-50/40 dark:bg-white/3 overflow-hidden"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
      >
        {/* Search */}
        <div className="p-3 space-y-2 border-b border-pink-100/50 dark:border-white/5">
          <Input placeholder="Search notes..." icon={<Search size={14} />} value={search} onChange={e => setSearch(e.target.value)} className="text-sm" />
          <div className="flex gap-1.5 flex-wrap">
            <button onClick={() => setFilterSubject('')}
              className={`text-xs px-2.5 py-1 rounded-full font-medium transition-all ${!filterSubject ? 'bg-pink-200/80 text-pink-700 dark:bg-pink-800/50 dark:text-pink-300' : 'bg-white/60 dark:bg-white/10 text-gray-500 hover:bg-pink-50'}`}
            >All</button>
            {SUBJECT_LIST.slice(0, 5).map(s => (
              <button key={s} onClick={() => setFilterSubject(s === filterSubject ? '' : s)}
                className={`text-xs px-2.5 py-1 rounded-full font-medium transition-all ${filterSubject === s ? 'text-white' : 'bg-white/60 dark:bg-white/10 text-gray-500 hover:bg-pink-50'}`}
                style={filterSubject === s ? { background: SUBJECT_COLORS[s] } : {}}
              >{s}</button>
            ))}
          </div>
        </div>

        {/* New Note Input */}
        <div className="p-3 border-b border-pink-100/50 dark:border-white/5">
          <div className="flex gap-2">
            <input value={newNoteTitle} onChange={e => setNewNoteTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createNote()}
              placeholder="New note title..."
              className="flex-1 input-base text-sm py-2"
            />
            <Button size="icon" onClick={createNote} disabled={!newNoteTitle.trim()} icon={<Plus size={16} />} />
          </div>
        </div>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)
          ) : filtered.length === 0 ? (
            <EmptyState icon="📝" title="No notes yet" message="Create your first note above" />
          ) : filtered.map(note => (
            <motion.button
              key={note.id}
              onClick={() => setSelectedNote(note)}
              className={`w-full text-left p-3 rounded-2xl transition-all group ${
                selectedNote?.id === note.id
                  ? 'bg-white dark:bg-white/15 shadow-soft'
                  : 'hover:bg-white/60 dark:hover:bg-white/10'
              }`}
              whileHover={{ x: 2 }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-gray-800 dark:text-gray-100 truncate">{note.title}</div>
                  <div className="text-xs text-gray-400 mt-0.5 truncate">
                    {note.wordCount} words · {note.updatedAt ? formatRelative(note.updatedAt instanceof Timestamp ? note.updatedAt.toDate() : note.updatedAt) : ''}
                  </div>
                  {note.subject && (
                    <Badge color={SUBJECT_COLORS[note.subject] || '#F48FB1'} variant="soft" className="mt-1">{note.subject}</Badge>
                  )}
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); toggleFavorite(note); }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1"
                >
                  {note.isFavorite ? <Star size={13} className="text-yellow-400 fill-yellow-400" /> : <StarOff size={13} className="text-gray-300" />}
                </button>
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Editor Area */}
      {selectedNote ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Editor Header */}
          <div className="px-6 py-3 border-b border-pink-100/50 dark:border-white/5 flex items-center gap-3 bg-white/50 dark:bg-gray-950/50 backdrop-blur-sm">
            <input
              value={selectedNote.title}
              onChange={e => updateTitle(e.target.value)}
              className="flex-1 font-display font-bold text-lg text-gray-800 dark:text-gray-100 bg-transparent border-none outline-none placeholder-gray-300"
              placeholder="Note title..."
            />
            <div className="flex items-center gap-2">
              {/* AI Actions */}
              <div className="flex gap-1">
                {AI_ACTIONS.slice(0, 3).map(action => (
                  <button key={action.key} onClick={() => handleAI(action.key)} title={action.label}
                    className="text-sm px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-white/10 text-pink-600 dark:text-pink-300 hover:bg-pink-100 dark:hover:bg-white/20 transition-colors font-medium"
                  >
                    {action.icon}
                  </button>
                ))}
                <button onClick={() => setAiPanelOpen(!aiPanelOpen)}
                  className="text-sm px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-400 to-lavender-400 text-white font-medium hover:opacity-90 transition-opacity flex items-center gap-1"
                >
                  <Sparkles size={13} /> AI
                </button>
              </div>
              {/* File Attach */}
              <button onClick={() => fileRef.current?.click()}
                className="p-2 rounded-xl hover:bg-pink-50 dark:hover:bg-white/10 text-gray-400 hover:text-pink-400 transition-colors"
                title="Attach file"
              >
                {uploading ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />}
              </button>
              <input ref={fileRef} type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.docx,.ppt,.png,.jpg,.jpeg" />
              {/* Delete */}
              <button onClick={() => deleteNote(selectedNote.id)}
                className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-400 transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {/* TipTap Editor */}
          <div className="flex-1 overflow-hidden flex">
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="tiptap-editor flex-1 overflow-hidden flex flex-col">
                <EditorToolbar editor={editor} />
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  <EditorContent editor={editor} className="min-h-full" />
                </div>
              </div>

              {/* Attachments */}
              {selectedNote.attachments?.length > 0 && (
                <div className="px-6 py-3 border-t border-pink-100/50 dark:border-white/5 bg-pink-50/30 dark:bg-white/3">
                  <div className="text-xs font-semibold text-gray-400 mb-2">📎 Attachments</div>
                  <div className="flex gap-2 flex-wrap">
                    {selectedNote.attachments.map(att => (
                      <a key={att.id} href={att.url} target="_blank" rel="noopener noreferrer"
                        className="text-xs flex items-center gap-1.5 bg-white dark:bg-white/10 rounded-xl px-3 py-1.5 hover:bg-pink-50 dark:hover:bg-white/20 transition-colors text-gray-600 dark:text-gray-300 border border-pink-100/50 dark:border-white/10"
                      >
                        <Paperclip size={10} className="text-pink-400" />
                        {att.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* AI Panel */}
            <AnimatePresence>
              {aiPanelOpen && (
                <motion.div
                  className="w-80 border-l border-pink-100/50 dark:border-white/5 bg-white/60 dark:bg-gray-950/60 flex flex-col overflow-hidden"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 320, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                >
                  <div className="p-4 border-b border-pink-100/50 dark:border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-pink-400" />
                      <span className="font-semibold text-sm text-gray-800 dark:text-gray-100">AI Assistant</span>
                    </div>
                    <button onClick={() => setAiPanelOpen(false)} className="p-1 hover:bg-pink-50 dark:hover:bg-white/10 rounded-lg">
                      <X size={14} className="text-gray-400" />
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="p-3 border-b border-pink-100/50 dark:border-white/5 space-y-1.5">
                    {AI_ACTIONS.map(action => (
                      <button key={action.key} onClick={() => handleAI(action.key)}
                        className="w-full text-left text-sm px-3 py-2 rounded-xl hover:bg-pink-50 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-colors font-medium"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>

                  {/* Output */}
                  <div className="flex-1 overflow-y-auto p-4">
                    {aiLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Spinner size="md" />
                        <span className="ml-3 text-sm text-gray-400">Thinking...</span>
                      </div>
                    ) : aiOutput ? (
                      <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                        {aiOutput}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="text-3xl mb-2">🤖</div>
                        <p className="text-sm text-gray-400">Select an AI action to get started</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState icon="📓" title="Select or create a note"
            message="Choose a note from the sidebar or create a new one to start writing"
          />
        </div>
      )}
    </div>
  );
};

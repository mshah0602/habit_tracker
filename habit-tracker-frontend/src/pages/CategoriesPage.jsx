import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api/categories.api';
import toast from 'react-hot-toast';
import { Tag } from 'lucide-react';

const CATEGORY_COLORS = ['#576238','#FFD95D','#c0392b','#2980b9','#8e44ad','#e67e22','#1abc9c','#e84393'];

function CategoryForm({ defaultValues, onSubmit, onCancel, isLoading }) {
  const [name,  setName]  = useState(defaultValues?.name  || '');
  const [color, setColor] = useState(defaultValues?.color || '#576238');
  const [icon,  setIcon]  = useState(defaultValues?.icon  || '🏷️');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Name is required');
    onSubmit({ name, color, icon });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Category Name *" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Health" />
      <div>
        <label className="text-sm font-medium text-text-primary block mb-2">Emoji</label>
        <input className="input-base w-24 text-center text-xl" value={icon} onChange={e => setIcon(e.target.value)} maxLength={2} />
      </div>
      <div>
        <label className="text-sm font-medium text-text-primary block mb-2">Color</label>
        <div className="flex gap-2 flex-wrap">
          {CATEGORY_COLORS.map(c => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${color === c ? 'border-text-primary scale-110' : 'border-transparent'}`}
              style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>
      <div className="flex gap-3 pt-1">
        <Button type="submit" className="flex-1" loading={isLoading}>Save</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

export function CategoriesPage() {
  const [newOpen,    setNewOpen]    = useState(false);
  const [editCat,    setEditCat]    = useState(null);
  const qc = useQueryClient();

  const { data: categories = [], isLoading } = useQuery({ queryKey: ['categories'], queryFn: getCategories });

  const createMut = useMutation({
    mutationFn: createCategory,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); setNewOpen(false); toast.success('Category created!'); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateCategory(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); setEditCat(null); toast.success('Category updated!'); },
  });

  const deleteMut = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); toast.success('Category deleted'); },
  });

  const handleDelete = (cat) => {
    if (window.confirm(`Delete category "${cat.name}"?`)) deleteMut.mutate(cat.id);
  };

  return (
    <div>
      <Header title="Categories" />

      <div className="px-6 py-6 max-w-2xl">
        <div className="flex justify-end mb-5">
          <Button onClick={() => setNewOpen(true)}>
            <Plus size={16} /> New Category
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[1,2,3].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories yet"
            description="Organise your habits into categories."
            icon={<Tag size={28} />}
            action={<Button onClick={() => setNewOpen(true)}><Plus size={16} /> New Category</Button>}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {/* New category card */}
            <motion.button
              onClick={() => setNewOpen(true)}
              className="card p-5 flex flex-col items-center justify-center gap-2 border-dashed bg-eggshell/50 hover:bg-eggshell cursor-pointer min-h-[120px] transition-colors"
              whileHover={{ scale: 1.02 }}
            >
              <Plus size={22} className="text-text-hint" />
              <span className="text-sm text-text-hint font-medium">New Category</span>
            </motion.button>

            <AnimatePresence>
              {categories.map(cat => (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="card p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="text-lg">{cat.icon}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setEditCat(cat)} className="p-1.5 rounded-lg text-text-hint hover:bg-eggshell hover:text-moss transition-colors">
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => handleDelete(cat)} className="p-1.5 rounded-lg text-text-hint hover:bg-red-50 hover:text-danger transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-text-primary">{cat.name}</h3>
                    <p className="text-xs text-text-hint">{cat.habit_count || 0} habits</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <Modal isOpen={newOpen} onClose={() => setNewOpen(false)} title="New Category" size="sm">
        <CategoryForm onSubmit={(data) => createMut.mutate(data)} onCancel={() => setNewOpen(false)} isLoading={createMut.isPending} />
      </Modal>

      <Modal isOpen={!!editCat} onClose={() => setEditCat(null)} title="Edit Category" size="sm">
        {editCat && (
          <CategoryForm
            defaultValues={editCat}
            onSubmit={(data) => updateMut.mutate({ id: editCat.id, data })}
            onCancel={() => setEditCat(null)}
            isLoading={updateMut.isPending}
          />
        )}
      </Modal>
    </div>
  );
}

export default CategoriesPage;

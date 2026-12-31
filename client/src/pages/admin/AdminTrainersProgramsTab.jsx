import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

export function AdminTrainersTab() {
  const toast = useToast();
  const [trainers, setTrainers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/trainers');
      setTrainers(res.trainers || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = (t = null) => {
    setEditing(t);
    setForm(
      t || {
        full_name: '',
        email: '',
        phone: '',
        specialization: '',
        experience_years: 3,
        certifications: '',
        bio: '',
        photo_url: '/images/trainer-marcus.jpg',
        instagram_handle: '',
        availability: 'Mon - Sat, 6:00 AM - 8:00 PM'
      }
    );
    setOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.upload('/api/admin/upload', file);
      setForm((prev) => ({ ...prev, photo_url: res.url }));
      toast.success('Photo uploaded.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = editing
        ? await api.put(`/api/admin/trainers/${editing.id}`, form)
        : await api.post('/api/admin/trainers', form);
      toast.success(res.message);
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Delete trainer ${t.full_name}?`)) return;
    try {
      const res = await api.del(`/api/admin/trainers/${t.id}`);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={() => openModal(null)} className="inline-flex items-center gap-2 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-5 py-3 cursor-pointer">
          <Plus className="w-4 h-4" /> Add Trainer
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {trainers.map((t) => (
          <div key={t.id} className="bg-[#111111] border border-white/10 overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#090909]">
              <img src={t.photo_url || '/images/trainer-marcus.jpg'} alt={t.full_name} className="w-full h-full object-cover object-top" />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-bold uppercase text-2xl">{t.full_name}</h3>
                <p className="text-xs text-[#FF5A1F] mt-0.5">{t.specialization}</p>
                <p className="text-xs text-[#858585] mt-2">{t.experience_years} yrs • {t.assigned_members_count || 0} members</p>
              </div>
              <div className="mt-5 pt-4 border-t border-white/10 flex justify-end gap-1.5">
                <button onClick={() => openModal(t)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-[#FF5A1F] cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => handleDelete(t)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Trainer' : 'Add Trainer'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Full Name *</label>
              <input required className="forge-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Email *</label>
              <input required type="email" className="forge-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Specialization *</label>
              <input required className="forge-input" value={form.specialization || ''} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Experience (Years)</label>
              <input type="number" className="forge-input" value={form.experience_years || 1} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Phone</label>
              <input className="forge-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Availability</label>
              <input className="forge-input" value={form.availability || ''} onChange={(e) => setForm({ ...form, availability: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="forge-label">Certifications</label>
            <input className="forge-input" value={form.certifications || ''} onChange={(e) => setForm({ ...form, certifications: e.target.value })} />
          </div>
          <div>
            <label className="forge-label">Bio</label>
            <textarea rows={3} className="forge-input" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
          <div className="flex items-center gap-3">
            <input className="forge-input flex-1 text-xs" placeholder="Photo URL" value={form.photo_url || ''} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} />
            <label className="inline-flex items-center gap-2 border border-white/20 px-4 py-3 text-xs uppercase cursor-pointer hover:border-[#FF5A1F]">
              <Upload className="w-3.5 h-3.5" /> {uploading ? '...' : 'Upload'}
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 border border-white/20 text-xs uppercase text-[#A0A0A0] cursor-pointer">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase cursor-pointer">Save Trainer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminProgramsTab() {
  const toast = useToast();
  const [programs, setPrograms] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});

  const load = useCallback(async () => {
    try {
      const [pRes, tRes] = await Promise.all([api.get('/api/admin/programs'), api.get('/api/admin/trainers')]);
      setPrograms(pRes.programs || []);
      setTrainers(tRes.trainers || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = (p = null) => {
    setEditing(p);
    setForm(
      p || {
        title: '',
        category: 'Strength Training',
        difficulty: 'All Levels',
        duration_minutes: 60,
        schedule_days: 'Mon / Wed / Fri',
        schedule_time: '6:30 AM',
        trainer_id: '',
        max_capacity: 18,
        description: '',
        image_url: '/images/program-strength.jpg'
      }
    );
    setOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = editing
        ? await api.put(`/api/admin/programs/${editing.id}`, form)
        : await api.post('/api/admin/programs', form);
      toast.success(res.message);
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete program "${p.title}"?`)) return;
    try {
      const res = await api.del(`/api/admin/programs/${p.id}`);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button onClick={() => openModal(null)} className="inline-flex items-center gap-2 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase tracking-[0.16em] px-5 py-3 cursor-pointer">
          <Plus className="w-4 h-4" /> Add Program
        </button>
      </div>

      <div className="bg-[#111111] border border-white/10 overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="border-b border-white/10 text-[0.62rem] uppercase tracking-[0.16em] text-[#858585]">
            <tr>
              <th className="py-4 px-5">Program</th>
              <th className="py-4 px-5">Category</th>
              <th className="py-4 px-5">Schedule</th>
              <th className="py-4 px-5">Lead Trainer</th>
              <th className="py-4 px-5">Capacity</th>
              <th className="py-4 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {programs.map((p) => (
              <tr key={p.id} className="hover:bg-[#161616]">
                <td className="py-4 px-5 font-semibold text-sm text-[#F5F5F5]">{p.title}</td>
                <td className="py-4 px-5 text-[#FF5A1F]">{p.category}</td>
                <td className="py-4 px-5 text-[#A0A0A0]">{p.schedule_days} • {p.schedule_time}</td>
                <td className="py-4 px-5 text-[#C8C8C8]">{p.trainer_name || 'Unassigned'}</td>
                <td className="py-4 px-5 tabular-nums">{p.max_capacity}</td>
                <td className="py-4 px-5 text-right">
                  <div className="inline-flex gap-1.5">
                    <button onClick={() => openModal(p)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-[#FF5A1F] cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                    <button onClick={() => handleDelete(p)} className="p-2 border border-white/10 text-[#A0A0A0] hover:text-red-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Program' : 'Create Program'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Title *</label>
              <input required className="forge-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Category *</label>
              <input required className="forge-input" value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="forge-label">Difficulty</label>
              <select className="forge-input" value={form.difficulty || 'All Levels'} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option>All Levels</option>
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div>
              <label className="forge-label">Minutes</label>
              <input type="number" className="forge-input" value={form.duration_minutes || 60} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Capacity</label>
              <input type="number" className="forge-input" value={form.max_capacity || 18} onChange={(e) => setForm({ ...form, max_capacity: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="forge-label">Days *</label>
              <input required className="forge-input" value={form.schedule_days || ''} onChange={(e) => setForm({ ...form, schedule_days: e.target.value })} />
            </div>
            <div>
              <label className="forge-label">Time *</label>
              <input required className="forge-input" value={form.schedule_time || ''} onChange={(e) => setForm({ ...form, schedule_time: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="forge-label">Trainer</label>
            <select className="forge-input" value={form.trainer_id || ''} onChange={(e) => setForm({ ...form, trainer_id: e.target.value })}>
              <option value="">Unassigned</option>
              {trainers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="forge-label">Description</label>
            <textarea rows={3} className="forge-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 border border-white/20 text-xs uppercase text-[#A0A0A0] cursor-pointer">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-[#FF5A1F] text-[#090909] font-bold text-xs uppercase cursor-pointer">Save Program</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

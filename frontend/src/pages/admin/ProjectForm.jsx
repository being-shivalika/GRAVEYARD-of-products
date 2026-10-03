import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { createProject, updateProject, fetchProjectBySlug } from '../../utils/api';
import AdminNav from './AdminNav';

export default function AdminProjectForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [formData, setFormData] = useState({
    name: '', slug: '', shortDescription: '', type: 'hackathon', status: 'building', limboState: '', year: new Date().getFullYear(), team: [], technologies: '', problem: '', idea: '', solution: '', impact: '', existingAlternatives: '', features: '', currentState: '', outcome: '', lessonsLearned: '', liveUrl: '', githubUrl: '', figmaUrl: '', demoUrl: '', documentationUrl: ''
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEdit) {
      fetchProjectBySlug(id).then(data => {
        setFormData({
          ...data,
          technologies: data.technologies ? data.technologies.join(', ') : '',
          features: data.features ? data.features.join('\n') : ''
        });
      }).catch(() => setError('Failed to load project'));
    }
  }, [id, isEdit]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        technologies: formData.technologies.split(',').map(t => t.trim()).filter(Boolean),
        features: formData.features.split('\n').map(f => f.trim()).filter(Boolean)
      };
      
      if (isEdit) await updateProject(id, payload);
      else await createProject(payload);
      
      navigate('/admin/projects');
    } catch (err) {
      setError(err.message || 'Error saving project');
    }
  };

  const InputRow = ({ label, name, type = 'text', required = false, ...props }) => (
    <div className="mb-4">
      <label className="block text-[#a3a3a3] text-xs font-pixel uppercase tracking-widest mb-2">{label} {required && '*'}</label>
      {type === 'textarea' ? (
        <textarea name={name} value={formData[name]} onChange={handleChange} required={required} className="w-full bg-[#0a0a0a] border border-[#262626] p-3 text-white focus:outline-none focus:border-white h-24 font-sans text-sm" {...props} />
      ) : type === 'select' ? (
        <select name={name} value={formData[name]} onChange={handleChange} required={required} className="w-full bg-[#0a0a0a] border border-[#262626] p-3 text-white focus:outline-none focus:border-white font-sans text-sm" {...props}>
          {props.children}
        </select>
      ) : (
        <input type={type} name={name} value={formData[name]} onChange={handleChange} required={required} className="w-full bg-[#0a0a0a] border border-[#262626] p-3 text-white focus:outline-none focus:border-white font-sans text-sm" {...props} />
      )}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <AdminNav />
      <h1 className="text-2xl font-stalinist text-white mb-8">{isEdit ? 'EDIT PROJECT' : 'NEW PROJECT'}</h1>
      {error && <div className="text-red-500 mb-6 font-pixel text-xs">{error}</div>}
      
      <form onSubmit={handleSubmit} className="space-y-12 pb-24">
        
        <fieldset className="border border-[#1a1a1a] p-6 bg-[#070707]">
          <legend className="font-pixel text-sm uppercase tracking-widest text-white px-2">Identity</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <InputRow label="Project Name" name="name" required />
            <InputRow label="Slug" name="slug" required />
            <div className="md:col-span-2">
              <InputRow label="Short Description" name="shortDescription" required />
            </div>
            <InputRow label="Type" name="type" type="select">
              <option value="hackathon">Hackathon</option>
              <option value="product">Product</option>
              <option value="experiment">Experiment</option>
              <option value="concept">Concept</option>
            </InputRow>
            <InputRow label="Status" name="status" type="select">
              <option value="building">Building</option>
              <option value="limbo">Limbo</option>
              <option value="heaven">Heaven</option>
              <option value="archived">Archived</option>
            </InputRow>
            <InputRow label="Limbo State (if applicable)" name="limboState" />
            <InputRow label="Year" name="year" type="number" />
          </div>
        </fieldset>

        <fieldset className="border border-[#1a1a1a] p-6 bg-[#070707]">
          <legend className="font-pixel text-sm uppercase tracking-widest text-white px-2">Story</legend>
          <div className="mt-4 space-y-4">
            <InputRow label="Context & Problem" name="problem" type="textarea" />
            <InputRow label="The Idea" name="idea" type="textarea" />
            <InputRow label="The Solution" name="solution" type="textarea" />
            <InputRow label="Impact / Result" name="impact" type="textarea" />
          </div>
        </fieldset>

        <fieldset className="border border-[#1a1a1a] p-6 bg-[#070707]">
          <legend className="font-pixel text-sm uppercase tracking-widest text-white px-2">Build</legend>
          <div className="mt-4 space-y-4">
            <InputRow label="Technologies (comma separated)" name="technologies" />
            <InputRow label="Features (one per line)" name="features" type="textarea" />
          </div>
        </fieldset>

        <fieldset className="border border-[#1a1a1a] p-6 bg-[#070707]">
          <legend className="font-pixel text-sm uppercase tracking-widest text-white px-2">History</legend>
          <div className="mt-4 space-y-4">
            <InputRow label="Current State" name="currentState" type="textarea" />
            <InputRow label="Outcome" name="outcome" type="textarea" />
            <InputRow label="Lessons Learned" name="lessonsLearned" type="textarea" />
          </div>
        </fieldset>

        <fieldset className="border border-[#1a1a1a] p-6 bg-[#070707]">
          <legend className="font-pixel text-sm uppercase tracking-widest text-white px-2">Artifacts</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <InputRow label="Live URL" name="liveUrl" />
            <InputRow label="GitHub URL" name="githubUrl" />
            <InputRow label="Figma URL" name="figmaUrl" />
            <InputRow label="Demo URL" name="demoUrl" />
            <InputRow label="Documentation URL" name="documentationUrl" />
          </div>
        </fieldset>

        <button type="submit" className="w-full bg-white text-[#050505] font-pixel text-xs tracking-widest uppercase py-4 font-bold hover:bg-[#e2e8f0] transition-colors">
          {isEdit ? 'UPDATE PROJECT' : 'ARCHIVE PROJECT'}
        </button>
      </form>
    </div>
  );
}

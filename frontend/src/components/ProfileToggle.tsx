import { useApp } from '../context/AppContext';

export function ProfileToggle() {
  const { profile, setProfile } = useApp();

  const toggle = () => {
    setProfile(profile === 'Work' ? 'Personal' : 'Work');
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="relative w-[15ch] min-w-[15ch] py-2 rounded text-sm font-medium transition flex items-center justify-center text-white shadow-md border border-emerald-400/40 bg-gradient-to-b from-emerald-400/20 via-emerald-600 to-emerald-800 hover:from-emerald-400/30 hover:via-emerald-500 hover:to-emerald-700 overflow-hidden before:content-[''] before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/25 before:via-transparent before:to-transparent before:pointer-events-none"
      title={`Profile: ${profile}. Click to switch to ${profile === 'Work' ? 'Personal' : 'Work'}`}
    >
      <span>{profile}</span>
    </button>
  );
}

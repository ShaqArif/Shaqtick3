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
      className="relative w-[15ch] min-w-[15ch] py-2 rounded text-sm font-medium transition flex items-center justify-center text-[#211712] shadow-md border border-[#c9ab9c] bg-gradient-to-b from-[#ede3de] via-[#c9ab9c] to-[#a67359] hover:from-[#f6f1ee] hover:via-[#dbc7bd] hover:to-[#b88f7a] overflow-hidden before:content-[''] before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/25 before:via-transparent before:to-transparent before:pointer-events-none"
      title={`Profile: ${profile}. Click to switch to ${profile === 'Work' ? 'Personal' : 'Work'}`}
    >
      <span>{profile}</span>
    </button>
  );
}

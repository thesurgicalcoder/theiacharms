import { useUI } from '../../context/UIContext';
export default function Toast() {
  const { toast } = useUI();
  if (!toast) return null;
  return (
    <div key={toast.id} role="status" className="fixed bottom-24 left-1/2 z-[70] max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-fadeUp rounded-full bg-brand-wine px-5 py-2.5 text-center text-sm text-white shadow-xl ring-1 ring-brand-gold">
      {toast.message}
    </div>
  );
}

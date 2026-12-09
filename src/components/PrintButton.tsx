'use client';
import { Printer } from 'lucide-react';
export function PrintButton({ label = 'Imprimer ou enregistrer en PDF' }: { label?: string }) {
  return <button type="button" onClick={() => window.print()} className="btn btn-primary"><Printer size={17} />{label}</button>;
}

"use client";

import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";

type StepModalProps = {
  title: string;
  description?: string;
  steps: string[];
  compact?: boolean;
  step: number;
  error?: string;
  saving?: boolean;
  onClose: () => void;
  onBack: () => void;
  onNext: () => void;
  onSave: () => void;
  children: React.ReactNode;
};

export function StepModal({ title, description, steps, step, compact = false, error, saving, onClose, onBack, onNext, onSave, children }: StepModalProps) {
  const lastStep = step === steps.length - 1;
  return <div className="modal-backdrop form-backdrop" role="presentation" onMouseDown={onClose}>
    <section className={`step-modal${compact ? " compact" : ""}`} role="dialog" aria-modal="true" aria-labelledby="step-modal-title" onMouseDown={event => event.stopPropagation()}>
      <header>
        <div>{!compact && <span className="page-kicker">Cadastro guiado</span>}<h2 id="step-modal-title">{title}</h2>{description && <p>{description}</p>}</div>
        <button aria-label="Fechar" onClick={onClose}><X size={19} /></button>
      </header>
      {!compact && <ol className="stepper" aria-label="Etapas do formulário">{steps.map((label, index) => <li key={label} className={index === step ? "current" : index < step ? "done" : ""}><span>{index < step ? <Check size={12} /> : index + 1}</span><b>{label}</b></li>)}</ol>}
      <div className="step-form-content">{children}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer>
        <button className="secondary-button" onClick={onClose}>Cancelar</button>
        <div>{step > 0 && <button className="secondary-button" onClick={onBack}><ChevronLeft size={15} /> Anterior</button>}{lastStep ? <button className="dark-button" disabled={saving} onClick={onSave}>{saving ? "Salvando..." : "Salvar cadastro"}<Check size={15} /></button> : <button className="dark-button" onClick={onNext}>Próximo <ChevronRight size={15} /></button>}</div>
      </footer>
    </section>
  </div>;
}

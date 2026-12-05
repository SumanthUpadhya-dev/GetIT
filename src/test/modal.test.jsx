import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Modal } from '../components/common/Modal.jsx';

function ModalWithControlledInput() {
  const [open, setOpen] = useState(true);
  const [text, setText] = useState('');

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Controlled Modal">
      <input
        aria-label="Brand Name"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
    </Modal>
  );
}

describe('Modal focus stability', () => {
  it('retains focus in child input across controlled state updates with inline onClose', () => {
    render(<ModalWithControlledInput />);
    const input = screen.getByLabelText('Brand Name');
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'N' } });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'Nike' } });
    expect(input).toHaveValue('Nike');
    expect(document.activeElement).toBe(input);
  });
});

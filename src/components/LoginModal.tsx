import type { User } from '../lib/api';
import { LoginForm } from './LoginForm';
import { Modal } from './Modal';

interface LoginModalProps {
  onClose: () => void;
  onSuccess?: (user: User) => void;
  motivo?: string;
}

export function LoginModal({ onClose, onSuccess, motivo }: LoginModalProps) {
  return (
    <Modal titulo="Entrar" onClose={onClose}>
      <LoginForm ajuda={motivo} onSuccess={user => { onSuccess?.(user); onClose(); }} />
    </Modal>
  );
}

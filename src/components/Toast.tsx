import { createContext, useContext, useState, type ReactNode } from 'react';
import { Portal, Snackbar } from 'react-native-paper';

interface ToastContextValue {
  show: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Short confirmations and errors for actions that don't open a form. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const show = (text: string) => {
    setMessage(text);
    setVisible(true);
  };

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <Portal>
        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={5000}
          action={{ label: 'OK', onPress: () => setVisible(false) }}>
          {message}
        </Snackbar>
      </Portal>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside ToastProvider');
  return value;
}

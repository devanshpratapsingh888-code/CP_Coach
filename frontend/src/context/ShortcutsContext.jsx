import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import KeyboardShortcutsModal from '../components/KeyboardShortcutsModal';
import ShortcutHint from '../components/ShortcutHint';

const ShortcutsContext = createContext();

export const useShortcuts = () => useContext(ShortcutsContext);

export const ShortcutsProvider = ({ children }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeHint, setActiveHint] = useState(null);
  const hintTimeoutRef = useRef(null);

  const openModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  const triggerHint = useCallback((shortcut, description) => {
    if (hintTimeoutRef.current) {
      clearTimeout(hintTimeoutRef.current);
    }
    setActiveHint({ shortcut, description });
    hintTimeoutRef.current = setTimeout(() => {
      setActiveHint(null);
    }, 1500);
  }, []);

  return (
    <ShortcutsContext.Provider value={{ isModalOpen, openModal, closeModal, triggerHint }}>
      {children}
      {isModalOpen && (
        <KeyboardShortcutsModal isOpen={isModalOpen} onClose={closeModal} />
      )}
      {activeHint && (
        <ShortcutHint 
          shortcut={activeHint.shortcut} 
          description={activeHint.description} 
        />
      )}
    </ShortcutsContext.Provider>
  );
};

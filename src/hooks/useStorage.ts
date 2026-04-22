import { useState, useEffect, ChangeEvent } from 'react';
import { AppState, INITIAL_STATE } from '../types';

const STORAGE_KEY = 'zenith_productivity_v1';

export function useStorage() {
  const [state, setState] = useState<AppState>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return INITIAL_STATE;
    try {
      const parsed = JSON.parse(stored);
      
      // Migration: noFap -> nofat (renaming)
      if (parsed.noFap && !parsed.nofat) {
        parsed.nofat = parsed.noFap;
      }

      // Ensure all top-level keys from INITIAL_STATE exist
      const mergedShiftConfigs = [...INITIAL_STATE.shiftConfigs];
      if (parsed.shiftConfigs) {
        parsed.shiftConfigs.forEach((c: any) => {
          const index = mergedShiftConfigs.findIndex(mc => mc.type === c.type);
          if (index !== -1) {
            mergedShiftConfigs[index] = c;
          }
        });
      }

      return {
        ...INITIAL_STATE,
        ...parsed,
        shiftConfigs: mergedShiftConfigs,
        // Deep ensure sub-objects exist if needed
        nofat: parsed.nofat || INITIAL_STATE.nofat,
        budgets: parsed.budgets || INITIAL_STATE.budgets,
        settings: { ...INITIAL_STATE.settings, ...parsed.settings }
      };
    } catch (e) {
      console.error('Error parsing storage', e);
      return INITIAL_STATE;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const resetData = () => {
    if (window.confirm('¿Estás seguro de que quieres restablecer todos los datos? Esta acción es irreversible.')) {
      setState(INITIAL_STATE);
    }
  };

  const exportData = () => {
    const dataStr = JSON.stringify(state);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `zenith_backup_${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const importData = (event: ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (event.target.files && event.target.files[0]) {
      fileReader.readAsText(event.target.files[0], "UTF-8");
      fileReader.onload = (e) => {
        try {
          const contents = e.target?.result;
          if (typeof contents === 'string') {
            const importedState = JSON.parse(contents);
            setState(importedState);
            alert('Datos importados correctamente.');
          }
        } catch (err) {
          alert('Error al importar el archivo. Formato no válido.');
        }
      };
    }
  };

  return { state, setState, resetData, exportData, importData };
}

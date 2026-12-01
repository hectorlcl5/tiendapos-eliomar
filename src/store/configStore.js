import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../services/supabase';

let saveTimeout = null;

export const useConfigStore = create(
  persist(
    (set) => ({
      tasaBcv: '1',

      fetchTasaBcv: async () => {
        try {
          const { data, error } = await supabase
            .from('configuracion')
            .select('tasa_bcv')
            .eq('id', 1)
            .maybeSingle();

          if (!error && data?.tasa_bcv) {
            set({ tasaBcv: String(data.tasa_bcv) });
          }
        } catch (err) {
          console.error('Error al obtener tasa BCV:', err.message);
        }
      },

      setTasaBcv: (nuevaTasa) => {
        const valorSaneado = String(nuevaTasa).replace(',', '.');
        set({ tasaBcv: valorSaneado });

        const parsed = parseFloat(valorSaneado);
        if (!isNaN(parsed) && parsed > 0) {
          if (saveTimeout) clearTimeout(saveTimeout);
          saveTimeout = setTimeout(async () => {
            const { error } = await supabase
              .from('configuracion')
              .upsert({
                id: 1,
                tasa_bcv: parsed,
                updated_at: new Date().toISOString(),
              });
            if (error) {
              console.error('Error al guardar tasa BCV:', error.message);
            }
          }, 400);
        }
      },
    }),
    {
      name: 'pos-config-storage',
    }
  )
);
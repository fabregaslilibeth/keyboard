import { create } from "zustand";

type SoundStore = { sound: boolean; setSound: (sound: boolean) => void };

/** Sound on or off, shared by every page. */
export const useSound = create<SoundStore>()((set) => ({ sound: true, setSound: (sound) => set({ sound }) }));

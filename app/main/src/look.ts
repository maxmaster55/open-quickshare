// The desktop's own look: look.css in the app's config folder, applied over the
// app's styles. Without that file the app looks as built.
import { invoke } from '@tauri-apps/api/core';

const style = document.createElement('style');

/** Reads the file again, so that a changed look arrives. */
export async function applyLook() {
	style.textContent = await invoke<string | null>('get_look') ?? '';
	document.head.append(style); // stays the last stylesheet
}

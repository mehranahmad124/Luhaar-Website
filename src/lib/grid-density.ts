/** Catalogue grid size, chosen by the visitor and kept in their browser only. */
export const GRID_KEY = "craftvik.grid.v1";

/**
 * Runs before first paint (inline in the site layout) so a saved Compact choice does not flash
 * the comfortable grid first. Kept tiny and free of user data.
 */
export const GRID_BOOT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(GRID_KEY)})==="compact")document.documentElement.dataset.grid="compact"}catch(e){}`;

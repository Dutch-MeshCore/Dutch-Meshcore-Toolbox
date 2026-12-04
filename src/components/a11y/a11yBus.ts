// One place to ask for the accessibility dialog: the header button and the Accessibility page call this;
// the dialog (mounted once in ShellLayout) listens.
export const A11Y_DIALOG_EVENT = 'toolbox:a11y-dialog'

export function openA11yDialog(): void {
  window.dispatchEvent(new Event(A11Y_DIALOG_EVENT))
}

/** The universal access figure in a circle, for the header button (24px grid, stroke 1.8). */
export const A11Y_ICON = '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="7" r="1.2"/><path d="M7.5 9.6l4.5 1 4.5-1M12 10.6v3.2l-2.4 3.9M12 13.8l2.4 3.9"/>'

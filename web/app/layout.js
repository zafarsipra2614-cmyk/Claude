export const metadata = {
  title: 'A wedding invitation',
  description: 'An animated wedding invitation: open carved doors into a moonlit garden, scratch the gold to reveal the date, and release lanterns when you accept.',
  other: { 'claude:search': 'An animated 3D wedding invitation sample. Open carved palace doors, scroll through a moonlit garden of arches, scratch gold foil for the date and accept to release sky lanterns.' },
};
export const viewport = { width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}

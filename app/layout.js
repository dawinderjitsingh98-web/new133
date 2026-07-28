import './globals.css';
import { Toaster } from 'sonner';

export const metadata = {
  title: 'Nirbaan TV Scoreboard',
  description: 'Professional Multi-Sport Live Scoreboard Management System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased">
        {children}
        <Toaster theme="dark" position="top-right" richColors />
      </body>
    </html>
  );
}

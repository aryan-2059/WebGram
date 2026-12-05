import './globals.css';
import { AuthProvider } from '../context/AuthContext';

export const metadata = {
  title: 'WebGram — Social Media Platform',
  description: 'Connect, share moments, and message friends on WebGram.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

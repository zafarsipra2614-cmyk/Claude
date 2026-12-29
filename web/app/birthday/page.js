import Birthday from '../../components/birthday/Birthday';
import './birthday.css';

export const metadata = {
  title: 'A pop-up birthday card',
  description: 'An interactive paper pop-up birthday card: light and blow out the candles, pop balloons for wishes and unwrap a present.',
  other: { 'claude:search': 'An interactive 3D paper pop-up birthday card sample. Open the book, light and blow out candles on a layered cake, pop balloons to find wishes and unwrap a present for a message.' },
};

export default function Page() {
  return <Birthday />;
}

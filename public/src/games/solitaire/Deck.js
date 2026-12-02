import Card from './Card.js';

const SUITS = [ 'clubs', 'diamonds', 'hearts', 'spades' ];

//  Deck builds and Fisher-Yates shuffles a standard 52-card deck of Card instances.

export function createShuffledDeck (scene, x, y)
{
    const cards = [];

    for (const suit of SUITS)
    {
        for (let rank = 1; rank <= 13; rank++)
        {
            cards.push(new Card(scene, x, y, suit, rank));
        }
    }

    Phaser.Utils.Array.Shuffle(cards);

    return cards;
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Phaser.Utils.String.Pad() & UppercaseFirst() Arcade HUD', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.rectangle(400, 305, 620, 380, 0x0b1526, 0.9).setStrokeStyle(3, 0x66ccff);

        this.scores = [
            { name: 'alice', score: 94200, stage: 12 },
            { name: 'rich', score: 87500, stage: 11 },
            { name: 'ben', score: 62350, stage: 9 },
            { name: 'phaser', score: 4120, stage: 3 },
            { name: 'nova', score: 850, stage: 1 }
        ];

        this.boardText = this.add.text(400, 305, '', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#ffee88',
            lineSpacing: 16
        }).setOrigin(0.5);

        this.renderBoard();

        this.add.text(400, 545, 'Click anywhere to add random points and re-format the zero-padded leaderboard', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff'
        }).setOrigin(0.5);

        this.input.on('pointerdown', () =>
        {
            const pick = Phaser.Utils.Array.GetRandom(this.scores);
            pick.score += Phaser.Math.Between(500, 8500);
            this.scores.sort((a, b) => b.score - a.score);
            this.renderBoard();
        });
    }

    renderBoard ()
    {
        const header = 'RANK  PLAYER      STAGE     SCORE';
        const divider = '-------------------------------------';

        const rows = this.scores.map((entry, idx) =>
        {
            //  Pad(str, len, pad, dir): dir 1 = left pad, dir 2 = right pad
            const rank = Phaser.Utils.String.Pad(String(idx + 1), 2, '0', 1);
            const name = Phaser.Utils.String.Pad(Phaser.Utils.String.UppercaseFirst(entry.name), 10, ' ', 2);
            const stage = 'W-' + Phaser.Utils.String.Pad(String(entry.stage), 2, '0', 1);
            const score = Phaser.Utils.String.Pad(String(entry.score), 7, '0', 1);

            return `#${rank}   ${name}  ${stage}    ${score}`;
        });

        this.boardText.setText([ header, divider, ...rows ].join('\n'));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spooky.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Interactive Animation Frame Scrubber & Playback Controls', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.anims.create({
            key: 'slash',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });

        this.knight = this.add.sprite(400, 340, 'knight').setScale(4).setOrigin(0.5, 1);
        this.knight.play('slash');

        //  Frame indicator strip (14 individual frame cells)
        this.cells = [];
        for (let i = 0; i < 14; i++)
        {
            const cx = 140 + i * 40;
            const rect = this.add.rectangle(cx, 415, 34, 28, 0x1a2a40).setStrokeStyle(2, 0x5588bb);
            this.add.text(cx, 415, String(i + 1), { fontFamily: 'monospace', fontSize: '13px', color: '#ffffff' }).setOrigin(0.5);
            this.cells.push(rect);
        }

        this.info = this.add.text(400, 462, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const controls = [
            { x: 115, label: '|< Prev', fn: () => { this.knight.anims.pause(); this.knight.anims.previousFrame(); } },
            { x: 220, label: 'Play', fn: () => this.knight.anims.resume() },
            { x: 315, label: 'Pause', fn: () => this.knight.anims.pause() },
            { x: 425, label: 'Reverse', fn: () => this.knight.anims.reverse() },
            { x: 535, label: 'Next >|', fn: () => { this.knight.anims.pause(); this.knight.anims.nextFrame(); } },
            { x: 660, label: '0.4x / 1x / 2x', fn: () =>
            {
                const ts = this.knight.anims.timeScale;
                this.knight.anims.timeScale = ts === 1 ? 2 : (ts === 2 ? 0.4 : 1);
            } }
        ];

        for (const c of controls)
        {
            const btn = this.add.text(c.x, 530, c.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#24456b',
                padding: { x: 12, y: 9 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', c.fn);
        }
    }

    update ()
    {
        const anims = this.knight.anims;
        const curIdx = anims.currentFrame ? anims.currentFrame.index - 1 : 0;

        this.cells.forEach((cell, i) =>
        {
            cell.setFillStyle(i === curIdx ? 0xffaa22 : 0x1a2a40);
        });

        this.info.setText(
            `Frame: ${curIdx + 1} / 14  |  Dir: ${anims.forward ? 'FORWARD' : 'REVERSE'}  |  ` +
            `timeScale: ${anims.timeScale}x  |  ${anims.isPaused ? 'PAUSED' : 'PLAYING'}`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a2430',
    pixelArt: true,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

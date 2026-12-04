class Example extends Phaser.Scene
{
    music;
    buttons = [];
    nowPlayingText;
    activeMarker = 'title';

    preload ()
    {
        this.load.setPath('assets/audio/kyobi/');

        //  Explicitly pass the audio file URLs alongside the JSON spritemap.
        this.load.audioSprite('kyobi', 'kyobi.json', [
            'kyobi.ogg',
            'kyobi.mp3',
            'kyobi.m4a'
        ]);
    }

    create ()
    {
        this.add.text(400, 18, 'Loader: load.audioSprite() with Explicit Audio URLs', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, "load.audioSprite('kyobi', 'kyobi.json', [ 'kyobi.ogg', 'kyobi.mp3', 'kyobi.m4a' ])", {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.music = this.sound.addAudioSprite('kyobi');
        this.music.play('title');

        const spritemap = this.cache.json.get('kyobi').spritemap;
        const markerNames = Object.keys(spritemap);

        const cols = 3;
        const btnW = 232;
        const btnH = 58;
        const gapX = 16;
        const gapY = 12;
        const startX = (800 - (cols * btnW + (cols - 1) * gapX)) * 0.5 + btnW * 0.5;
        const startY = 112;

        for (let i = 0; i < markerNames.length; i++)
        {
            const name = markerNames[i];
            const info = spritemap[name];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = startX + col * (btnW + gapX);
            const cy = startY + row * (btnH + gapY);

            const bg = this.add.rectangle(cx, cy, btnW, btnH, 0x161f30)
                .setStrokeStyle(1.5, 0x334663)
                .setInteractive({ useHandCursor: true });

            const label = this.add.text(cx, cy - 9, name, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#e2e8f0'
            }).setOrigin(0.5);

            const dur = (info.end - info.start).toFixed(2);
            const meta = this.add.text(cx, cy + 12, `${info.start.toFixed(1)}s - ${info.end.toFixed(1)}s (${dur}s)${info.loop ? ' [LOOP]' : ''}`, {
                fontFamily: 'monospace',
                fontSize: '10px',
                color: '#7f97b2'
            }).setOrigin(0.5);

            bg.on('pointerdown', () =>
            {
                this.activeMarker = name;
                this.music.play(name);
                this.refreshButtons();
            });

            this.buttons.push({ name, bg, label, meta });
        }

        this.nowPlayingText = this.add.text(400, 558, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5);

        this.refreshButtons();
    }

    refreshButtons ()
    {
        for (let i = 0; i < this.buttons.length; i++)
        {
            const b = this.buttons[i];
            const active = b.name === this.activeMarker;
            b.bg.setFillStyle(active ? 0x14453d : 0x161f30)
                .setStrokeStyle(active ? 2 : 1.5, active ? 0x4ade80 : 0x334663);
            b.label.setColor(active ? '#86efac' : '#e2e8f0');
        }

        this.nowPlayingText.setText(`Active Marker: '${this.activeMarker}'   |   Click any marker pad to trigger sound`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

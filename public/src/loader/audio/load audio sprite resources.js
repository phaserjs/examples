class Example extends Phaser.Scene
{
    music;
    buttons = [];
    nowPlayingText;
    activeMarker = 'title';

    preload ()
    {
        this.load.setPath('assets/audio/kyobi/');

        //  No audio URLs passed — Phaser automatically loads the "resources" array inside kyobi.json!
        this.load.audioSprite('kyobi', 'kyobi.json');
    }

    create ()
    {
        this.add.text(400, 16, 'Loader: load.audioSprite() via JSON "resources"', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        const json = this.cache.json.get('kyobi');
        const resources = json.resources || [];

        this.add.text(400, 42, `Auto-loaded from kyobi.json resources: [ ${resources.join(', ')} ]`, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#ffd166'
        }).setOrigin(0.5, 0);

        this.music = this.sound.addAudioSprite('kyobi');
        this.music.play('title');

        const spritemap = json.spritemap;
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

            const bg = this.add.rectangle(cx, cy, btnW, btnH, 0x1a1d30)
                .setStrokeStyle(1.5, 0x3b426b)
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
                color: '#8c97b8'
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
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.refreshButtons();
    }

    refreshButtons ()
    {
        for (let i = 0; i < this.buttons.length; i++)
        {
            const b = this.buttons[i];
            const active = b.name === this.activeMarker;
            b.bg.setFillStyle(active ? 0x163654 : 0x1a1d30)
                .setStrokeStyle(active ? 2 : 1.5, active ? 0x38bdf8 : 0x3b426b);
            b.label.setColor(active ? '#7dd3fc' : '#e2e8f0');
        }

        this.nowPlayingText.setText(`Active Marker: '${this.activeMarker}'   |   Click any marker pad to trigger sound`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1320',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

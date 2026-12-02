class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setScale(1.4);

        const spots = [
            { x: 180, y: 185, frame: 'hero-warrior', name: 'Citadel' },
            { x: 610, y: 195, frame: 'icegolem', name: 'Frost Peak' },
            { x: 210, y: 425, frame: 'magmagolem', name: 'Lava Core' },
            { x: 600, y: 420, frame: 'hero-mage', name: 'Arcane Tower' }
        ];

        for (const s of spots)
        {
            const sprite = this.add.sprite(s.x, s.y, 'monsters', s.frame)
                .setScale(0.65)
                .setInteractive({ useHandCursor: true });

            this.add.text(s.x, s.y + 78, s.name, {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffee88',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);

            //  Clicking any landmark pans and zooms smoothly right onto it
            sprite.on('pointerdown', () =>
            {
                this.cameras.main.pan(s.x, s.y, 650, 'Sine.easeInOut', true);
                this.cameras.main.zoomTo(1.85, 650, 'Sine.easeInOut', true);
                this.status.setText(`Focused on: ${s.name}  (Click Reset View to zoom out)`);
            });
        }

        //  UI overlay rendered by a fixed secondary camera so buttons never scale with zoom
        const uiLayer = this.add.layer();
        uiLayer.add(this.add.text(400, 28, 'Camera pan() & zoomTo() Cinematic Focus', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5));

        this.status = this.add.text(400, 566, 'Click any character to pan & zoom in — or click Reset View', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        uiLayer.add(this.status);

        const resetBtn = this.add.text(725, 32, 'Reset View', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffffff',
            backgroundColor: '#234a78',
            padding: { x: 12, y: 7 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerdown', () =>
        {
            this.cameras.main.pan(400, 300, 600, 'Sine.easeInOut', true);
            this.cameras.main.zoomTo(1, 600, 'Sine.easeInOut', true);
            this.status.setText('Overview — click any character to focus');
        });
        uiLayer.add(resetBtn);

        this.cameras.main.ignore(uiLayer);
        const uiCam = this.cameras.add(0, 0, 800, 600);
        uiCam.ignore(this.children.list.filter((c) => c !== uiLayer));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

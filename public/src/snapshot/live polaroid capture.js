class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Live Polaroid Snapshot (renderer.snapshotArea)', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#1b2838'
        }).setOrigin(0.5);

        //  Animated jellies bouncing across the left side of the canvas
        this.jellies = [];
        for (let i = 0; i < 4; i++)
        {
            const j = this.add.sprite(120 + i * 85, 290, 'jellies', `WithShadow/Jelly${i + 1}`)
                .setScale(0.38);
            this.jellies.push(j);
        }

        //  Camera viewfinder frame (260x200) on the left
        this.viewX = 110;
        this.viewY = 175;
        this.viewW = 280;
        this.viewH = 220;

        this.add.rectangle(this.viewX + this.viewW / 2, this.viewY + this.viewH / 2, this.viewW, this.viewH)
            .setStrokeStyle(4, 0xffffff);

        //  Polaroid display frame on the right showing the captured snapshot
        this.add.rectangle(600, 300, 260, 270, 0xffffff).setStrokeStyle(2, 0x334455);
        this.polaroidPlaceholder = this.add.rectangle(600, 275, 224, 176, 0x223344);
        this.add.text(600, 396, 'SNAP CAPTURED!', {
            fontFamily: 'Georgia',
            fontSize: '18px',
            fontStyle: 'italic',
            color: '#223344'
        }).setOrigin(0.5);

        this.snapCounter = 0;
        this.photoImage = null;

        const snapBtn = this.add.text(250, 470, 'Take Polaroid Snapshot', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#1b4965',
            padding: { x: 20, y: 11 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        snapBtn.on('pointerdown', () => this.takePhoto());

        this.add.text(400, 558, 'Click the button to call game.renderer.snapshotArea() and pin the capture to the Polaroid frame', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#1b2838'
        }).setOrigin(0.5);

        //  Capture an automatic initial Polaroid after 350ms so the frame is populated immediately
        this.time.delayedCall(350, () => this.takePhoto());
    }

    takePhoto ()
    {
        this.game.renderer.snapshotArea(this.viewX, this.viewY, this.viewW, this.viewH, (image) =>
        {
            const key = `polaroid-${++this.snapCounter}`;
            this.textures.addImage(key, image);

            if (this.photoImage)
            {
                this.photoImage.destroy();
            }

            this.photoImage = this.add.image(600, 275, key).setDisplaySize(224, 176);
            this.cameras.main.flash(150, 255, 255, 255);
        });
    }

    update (time)
    {
        this.jellies.forEach((j, i) =>
        {
            j.y = 285 + Math.sin(time * 0.004 + i * 1.1) * 58;
            j.angle = Math.sin(time * 0.003 + i) * 14;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

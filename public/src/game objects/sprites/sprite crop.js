class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('bunny', 'assets/sprites/bunny.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Sprite Crop & Dynamic Reveal', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Left: horizontal animated wipe
        this.add.sprite(175, 300, 'bunny').setScale(0.75).setAlpha(0.2);
        this.wipeSprite = this.add.sprite(175, 300, 'bunny').setScale(0.75);
        this.add.text(175, 470, 'Horizontal Wipe\nsetCrop(0, 0, w, h)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            align: 'center'
        }).setOrigin(0.5);

        //  Center: vertical bottom-to-top fill reveal
        this.add.sprite(400, 300, 'bunny').setScale(0.75).setAlpha(0.2);
        this.riseSprite = this.add.sprite(400, 300, 'bunny').setScale(0.75);
        this.add.text(400, 470, 'Vertical Charge Reveal\nsetCrop(0, y, w, h)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            align: 'center'
        }).setOrigin(0.5);

        //  Right: interactive spotlight crop window following the pointer
        this.add.sprite(625, 300, 'bunny').setScale(0.75).setAlpha(0.2);
        this.spotSprite = this.add.sprite(625, 300, 'bunny').setScale(0.75);
        this.spotBox = this.add.graphics();
        this.add.text(625, 470, 'Interactive Crop Window\nMove pointer over sprite', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88',
            align: 'center'
        }).setOrigin(0.5);

        //  Initialize spotlight crop in the center of the right bunny
        this.updateSpotlight(this.spotSprite.width / 2, this.spotSprite.height / 2);

        this.input.on('pointermove', (pointer) =>
        {
            const localX = (pointer.x - (this.spotSprite.x - this.spotSprite.displayWidth / 2)) / this.spotSprite.scaleX;
            const localY = (pointer.y - (this.spotSprite.y - this.spotSprite.displayHeight / 2)) / this.spotSprite.scaleY;

            if (localX >= 0 && localX <= this.spotSprite.width && localY >= 0 && localY <= this.spotSprite.height)
            {
                this.updateSpotlight(localX, localY);
            }
        });
    }

    updateSpotlight (cx, cy)
    {
        const cropW = 130;
        const cropH = 130;
        const x = Phaser.Math.Clamp(cx - cropW / 2, 0, this.spotSprite.width - cropW);
        const y = Phaser.Math.Clamp(cy - cropH / 2, 0, this.spotSprite.height - cropH);

        this.spotSprite.setCrop(x, y, cropW, cropH);

        const left = this.spotSprite.x - this.spotSprite.displayWidth / 2 + x * this.spotSprite.scaleX;
        const top = this.spotSprite.y - this.spotSprite.displayHeight / 2 + y * this.spotSprite.scaleY;

        this.spotBox.clear();
        this.spotBox.lineStyle(2, 0xffee55, 0.9);
        this.spotBox.strokeRect(left, top, cropW * this.spotSprite.scaleX, cropH * this.spotSprite.scaleY);
    }

    update (time)
    {
        const t = (Math.sin(time * 0.002 + 0.5) + 1) / 2;

        //  Horizontal wipe from left to right
        this.wipeSprite.setCrop(0, 0, this.wipeSprite.width * t, this.wipeSprite.height);

        //  Vertical fill rising from bottom to top
        const fillHeight = this.riseSprite.height * t;
        this.riseSprite.setCrop(0, this.riseSprite.height - fillHeight, this.riseSprite.width, fillHeight);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#22101a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

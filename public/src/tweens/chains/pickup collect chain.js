class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Tween Chain: Loot Drop -> Hover -> Fly to HUD', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Top-right HUD gem counter
        this.hudIcon = this.add.image(670, 82, 'diamond').setScale(1.4);
        this.gemsCollected = 0;
        this.hudText = this.add.text(705, 82, 'x 0', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffee66'
        }).setOrigin(0, 0.5);

        //  Clickable loot chest in the center
        this.chest = this.add.sprite(400, 380, 'crate')
            .setScale(1.8)
            .setInteractive({ useHandCursor: true });

        this.chest.on('pointerdown', () => this.popLoot());

        this.add.text(400, 545, 'Click the crate to burst gems — each gem runs a 3-stage tweens.chain() to the HUD', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);

        //  Trigger an automatic burst immediately so gems are mid-flight
        this.popLoot();
        this.time.addEvent({
            delay: 1400,
            loop: true,
            callback: () => this.popLoot()
        });
    }

    popLoot ()
    {
        //  Chest recoil squash
        this.tweens.add({
            targets: this.chest,
            scaleX: 2.05,
            scaleY: 1.55,
            duration: 90,
            yoyo: true,
            ease: 'Quad.easeOut'
        });

        for (let i = 0; i < 4; i++)
        {
            const gem = this.add.sprite(this.chest.x, this.chest.y - 20, 'diamond')
                .setScale(0.3)
                .setTint(Phaser.Display.Color.HSVToRGB(0.5 + i * 0.1, 0.65, 1).color);

            const spreadX = this.chest.x + Phaser.Math.Between(-150, 150);
            const popY = this.chest.y - Phaser.Math.Between(110, 175);

            //  Multi-stage choreographed animation with tweens.chain()
            this.tweens.chain({
                targets: gem,
                tweens: [
                    //  Stage 1: Pop out of the chest
                    { x: spreadX, y: popY, scale: 1.35, duration: 280 + i * 45, ease: 'Back.easeOut' },
                    //  Stage 2: Brief suspense hover
                    { y: popY - 14, duration: 180, ease: 'Sine.easeInOut' },
                    //  Stage 3: Zip directly into the top-right HUD counter
                    {
                        x: this.hudIcon.x,
                        y: this.hudIcon.y,
                        scale: 0.5,
                        duration: 420,
                        ease: 'Cubic.easeIn',
                        onComplete: () =>
                        {
                            gem.destroy();
                            this.gemsCollected++;
                            this.hudText.setText(`x ${this.gemsCollected}`);
                            this.tweens.add({
                                targets: this.hudIcon,
                                scale: { from: 1.9, to: 1.4 },
                                duration: 140,
                                ease: 'Back.easeOut'
                            });
                        }
                    }
                ]
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

class ShopScene extends Phaser.Scene
{
    constructor ()
    {
        super('ShopScene');
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Initialize shared cross-scene state in Phaser's global Scene Registry
        this.registry.set('coins', 250);
        this.registry.set('potions', 2);

        this.scene.launch('OverlayHud');

        this.add.text(400, 120, 'Shop Scene (Writes to this.registry)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const earnBtn = this.add.text(255, 290, '+50 Coins\n(registry.inc)', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#2a7b4f',
            align: 'center',
            padding: { x: 24, y: 16 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        earnBtn.on('pointerdown', () =>
        {
            this.registry.inc('coins', 50);
        });

        const buyBtn = this.add.text(545, 290, 'Buy Potion (-40)\n(registry.inc)', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#8f3b58',
            align: 'center',
            padding: { x: 24, y: 16 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        buyBtn.on('pointerdown', () =>
        {
            if (this.registry.get('coins') >= 40)
            {
                this.registry.inc('coins', -40);
                this.registry.inc('potions', 1);
            }
        });

        this.add.text(400, 520, 'OverlayHud listens to registry.events "changedata-coins" and "changedata-potions"', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);
    }
}

class OverlayHud extends Phaser.Scene
{
    constructor ()
    {
        super('OverlayHud');
    }

    create ()
    {
        this.add.rectangle(400, 38, 760, 56, 0x0b1628, 0.9).setStrokeStyle(2, 0xffcc44);

        this.coinsText = this.add.text(55, 38, `COINS: ${this.registry.get('coins')}`, {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffee55'
        }).setOrigin(0, 0.5);

        this.potionsText = this.add.text(745, 38, `POTIONS: ${this.registry.get('potions')}`, {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#66eeff'
        }).setOrigin(1, 0.5);

        //  Automatically react whenever ANY scene updates registry values
        this.registry.events.on('changedata-coins', (parent, value) =>
        {
            this.coinsText.setText(`COINS: ${value}`);
            this.tweens.add({ targets: this.coinsText, scale: { from: 1.2, to: 1 }, duration: 150 });
        });

        this.registry.events.on('changedata-potions', (parent, value) =>
        {
            this.potionsText.setText(`POTIONS: ${value}`);
            this.tweens.add({ targets: this.potionsText, scale: { from: 1.2, to: 1 }, duration: 150 });
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: [ ShopScene, OverlayHud ]
};

const game = new Phaser.Game(config);

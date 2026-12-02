class SelectScene extends Phaser.Scene
{
    constructor ()
    {
        super('SelectScene');
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 44, 'Choose Your Hero (Pass Data via scene.start)', {
            fontFamily: 'Arial',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        const heroes = [
            { frame: 'hero-warrior', name: 'Sir Aldric', hp: 140, atk: 24, tint: 0xffcc55 },
            { frame: 'hero-mage', name: 'Archmage Lyra', hp: 90, atk: 38, tint: 0x66ddff },
            { frame: 'assassin', name: 'Shade', hp: 105, atk: 32, tint: 0xff77bb }
        ];

        heroes.forEach((hero, i) =>
        {
            const x = 185 + i * 215;
            const y = 310;

            const card = this.add.rectangle(x, y, 185, 290, 0x0f1f36, 0.9)
                .setStrokeStyle(3, hero.tint)
                .setInteractive({ useHandCursor: true });

            this.add.sprite(x, y - 42, 'monsters', hero.frame).setScale(0.95);

            this.add.text(x, y + 72, `${hero.name}\nHP: ${hero.hp}  ATK: ${hero.atk}`, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ffffff',
                align: 'center',
                lineSpacing: 6
            }).setOrigin(0.5);

            card.on('pointerover', () => card.setFillStyle(0x1b375c, 0.95));
            card.on('pointerout', () => card.setFillStyle(0x0f1f36, 0.9));

            //  Pass the chosen hero object straight into BattleScene.init(data)
            card.on('pointerdown', () =>
            {
                this.scene.start('BattleScene', { hero });
            });
        });

        this.add.text(400, 535, 'Click any character card to call this.scene.start("BattleScene", { hero })', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }
}

class BattleScene extends Phaser.Scene
{
    constructor ()
    {
        super('BattleScene');
    }

    //  Receives the payload passed to scene.start('BattleScene', data)
    init (data)
    {
        this.heroData = data.hero;
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x99aacc);

        this.add.text(400, 44, `Battle Scene — Loaded: ${this.heroData.name}`, {
            fontFamily: 'Arial',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#ffee66'
        }).setOrigin(0.5);

        this.add.sprite(400, 285, 'monsters', this.heroData.frame).setScale(1.4);

        this.add.text(400, 420,
            `Received in init(data):\nHP: ${this.heroData.hp}   |   Attack: ${this.heroData.atk}`,
            {
                fontFamily: 'monospace',
                fontSize: '20px',
                color: '#ffffff',
                align: 'center'
            }
        ).setOrigin(0.5);

        const backBtn = this.add.text(400, 520, '<- Back to Hero Select', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#244b7a',
            padding: { x: 20, y: 11 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        backBtn.on('pointerdown', () => this.scene.start('SelectScene'));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: [ SelectScene, BattleScene ]
};

const game = new Phaser.Game(config);

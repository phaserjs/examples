class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'DataManager Helpers: incData() & toggleData()', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.hero = this.add.sprite(260, 315, 'monsters', 'hero-warrior').setScale(1.1);
        this.shieldRing = this.add.circle(260, 315, 96, 0x44ccff, 0.18).setStrokeStyle(4, 0x66eeff);

        //  Initialize typed state on the Game Object's DataManager
        this.hero.setData({
            level: 3,
            attack: 24,
            shielded: true
        });

        //  Stats sheet card
        this.add.rectangle(575, 295, 310, 230, 0x0c182c, 0.88).setStrokeStyle(2, 0x66aaff);
        this.sheetText = this.add.text(445, 205, '', {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#e8f4ff',
            lineSpacing: 14
        });

        const refreshSheet = () =>
        {
            const d = this.hero.data.values;
            this.shieldRing.setVisible(d.shielded);
            this.sheetText.setText(
                `HERO STATS\n` +
                `------------------\n` +
                `Level:    ${d.level}\n` +
                `Attack:   ${d.attack}\n` +
                `Shielded: ${d.shielded ? 'ON' : 'OFF'}`
            );
        };

        //  Single 'changedata' listener refreshes the entire UI sheet automatically
        this.hero.on('changedata', refreshSheet);
        refreshSheet();

        const lvlBtn = this.add.text(280, 520, 'Level Up (incData)', {
            fontFamily: 'Arial',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#256b48',
            padding: { x: 18, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        lvlBtn.on('pointerdown', () =>
        {
            this.hero.incData('level', 1);
            this.hero.incData('attack', 5);
        });

        const shieldBtn = this.add.text(535, 520, 'Toggle Shield (toggleData)', {
            fontFamily: 'Arial',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#244f82',
            padding: { x: 18, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        shieldBtn.on('pointerdown', () =>
        {
            this.hero.toggleData('shielded');
        });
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

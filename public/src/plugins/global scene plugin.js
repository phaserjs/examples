class TestPlugin extends Phaser.Plugins.BasePlugin
{
    callCount = 0;

    constructor (pluginManager)
    {
        super(pluginManager);
    }

    wibble (scene, x, y)
    {
        this.callCount++;

        const elephant = scene.add.image(x, y, 'elephant');
        elephant.setScale(Phaser.Math.FloatBetween(0.75, 1.15));

        scene.tweens.add({
            targets: elephant,
            y: y - 24,
            angle: { from: -10, to: 10 },
            duration: Phaser.Math.Between(900, 1400),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return this.callCount;
    }
}

class Example extends Phaser.Scene
{
    statusText;

    preload ()
    {
        this.load.image('elephant', 'assets/sprites/elephant.png');
    }

    create ()
    {
        this.add.text(400, 22, 'Global Plugin Mapped to Scene (this.test)', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 50, "Registered via plugins.global with mapping: 'test' — callable from any Scene", {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const panel = this.add.graphics();
        panel.fillStyle(0x172033, 1);
        panel.fillRoundedRect(48, 86, 704, 434, 10);
        panel.lineStyle(1, 0x2f4160, 1);
        panel.strokeRoundedRect(48, 86, 704, 434, 10);

        this.statusText = this.add.text(400, 548, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 574, 'Click anywhere or press SPACE to call this.test.wibble()', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        //  Invoke the global plugin right away so the scene is visibly active on load.
        this.spawnViaPlugin(240, 310);
        this.spawnViaPlugin(400, 290);
        this.spawnViaPlugin(560, 310);

        this.input.on('pointerdown', (pointer) =>
        {
            const x = Phaser.Math.Clamp(pointer.x, 110, 690);
            const y = Phaser.Math.Clamp(pointer.y, 150, 460);
            this.spawnViaPlugin(x, y);
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.spawnViaPlugin(Phaser.Math.Between(120, 680), Phaser.Math.Between(160, 450));
        });
    }

    spawnViaPlugin (x, y)
    {
        const total = this.test.wibble(this, x, y);
        this.statusText.setText(`this.test.wibble() called ${total} times  |  plugin key: 'TestPlugin'`);
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#0f1624',
    plugins: {
        global: [
            { key: 'TestPlugin', plugin: TestPlugin, start: false, mapping: 'test' }
        ]
    },
    scene: Example
};

const game = new Phaser.Game(config);

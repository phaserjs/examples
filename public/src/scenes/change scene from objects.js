const SceneA = {
    key: 'SceneA',

    preload: function ()
    {
        this.load.image('aqua_ball', 'assets/sprites/aqua_ball.png');
    },

    create: function ()
    {
        this.add.text(400, 20, 'Scenes from Plain Config Objects & Classes', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 48, 'SceneA (object) launches SceneB (object) and SceneC (Phaser.Scene class) in parallel', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Draw SceneA panel on the left.
        const g = this.add.graphics();
        g.fillStyle(0x162238, 1);
        g.fillRoundedRect(36, 92, 224, 412, 10);
        g.lineStyle(2, 0x38bdf8, 1);
        g.strokeRoundedRect(36, 92, 224, 412, 10);

        this.add.text(148, 114, 'SceneA', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5, 0);

        this.add.text(148, 144, 'Plain Object Config\n(Active Controller)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#a8bfd6',
            align: 'center'
        }).setOrigin(0.5, 0);

        const ball = this.add.image(148, 280, 'aqua_ball').setScale(2.5).setTint(0x38bdf8);
        this.tweens.add({
            targets: ball,
            y: 330,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Launch both SceneB and SceneC.
        this.scene.launch('SceneB');
        this.scene.launch('SceneC');

        const bFound = Boolean(this.scene.get('SceneB'));
        const cFound = Boolean(this.scene.get('SceneC'));

        this.add.text(148, 420, `scene.get('SceneB'): ${bFound ? 'OK' : 'NO'}\nscene.get('SceneC'): ${cFound ? 'OK' : 'NO'}`, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#7dd3fc',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);

        this.add.text(400, 556, 'Click or press B / C to toggle SceneB and SceneC sleep/wake', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        const toggleScene = (key) =>
        {
            if (this.scene.isSleeping(key))
            {
                this.scene.wake(key);
            }
            else
            {
                this.scene.sleep(key);
            }
        };

        this.input.keyboard.on('keydown-B', () => { toggleScene('SceneB'); });
        this.input.keyboard.on('keydown-C', () => { toggleScene('SceneC'); });
        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.x > 280 && pointer.x < 520)
            {
                toggleScene('SceneB');
            }
            else if (pointer.x >= 520)
            {
                toggleScene('SceneC');
            }
        });
    }
};

const SceneB = {
    key: 'SceneB',

    create: function ()
    {
        const g = this.add.graphics();
        g.fillStyle(0x1f1936, 1);
        g.fillRoundedRect(288, 92, 224, 412, 10);
        g.lineStyle(2, 0xc084fc, 1);
        g.strokeRoundedRect(288, 92, 224, 412, 10);

        this.add.text(400, 114, 'SceneB', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#c084fc'
        }).setOrigin(0.5, 0);

        this.add.text(400, 144, 'Plain Object Config\n(Launched by SceneA)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbb8e6',
            align: 'center'
        }).setOrigin(0.5, 0);

        const ball = this.add.image(400, 305, 'aqua_ball').setScale(2.5).setTint(0xc084fc);
        this.tweens.add({
            targets: ball,
            x: 440,
            duration: 1100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.add.text(400, 420, 'Click panel or press B\nto sleep / wake', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#d8b4fe',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);
    }
};

class SceneC extends Phaser.Scene
{
    constructor ()
    {
        super('SceneC');
    }

    create ()
    {
        const g = this.add.graphics();
        g.fillStyle(0x132b24, 1);
        g.fillRoundedRect(540, 92, 224, 412, 10);
        g.lineStyle(2, 0x34d399, 1);
        g.strokeRoundedRect(540, 92, 224, 412, 10);

        this.add.text(652, 114, 'SceneC', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#34d399'
        }).setOrigin(0.5, 0);

        this.add.text(652, 144, 'ES6 Phaser.Scene Class\n(Launched by SceneA)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#a7f3d0',
            align: 'center'
        }).setOrigin(0.5, 0);

        const ball = this.add.image(652, 305, 'aqua_ball').setScale(2.5).setTint(0x34d399);
        this.tweens.add({
            targets: ball,
            scale: 3.2,
            duration: 850,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.add.text(652, 420, 'Click panel or press C\nto sleep / wake', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#6ee7b7',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e131f',
    parent: 'phaser-example',
    scene: [ SceneA, SceneB, SceneC ]
};

const game = new Phaser.Game(config);

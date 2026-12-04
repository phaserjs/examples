class Example extends Phaser.Scene
{
    bloom;
    bloomActive = true;
    blendAmount = 1.6;
    blurStrength = 2.0;
    orbs = [];
    ring;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbPink', 'assets/sprites/orb-red.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x667799);

        //  Bright neon rings and orbiting energy orbs to showcase bloom threshold & glow.
        this.ring = this.add.graphics();

        const keys = [ 'orbBlue', 'orbPink', 'orbGreen' ];
        for (let i = 0; i < 12; i++)
        {
            const orb = this.add.image(400, 300, keys[i % 3]).setScale(2.0);
            this.orbs.push({ sprite: orb, phase: (i / 12) * Math.PI * 2, radius: 130 + (i % 2) * 75 });
        }

        this.add.text(400, 300, 'PHASER 4\nBLOOM', {
            fontFamily: 'monospace',
            fontSize: '42px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            align: 'center'
        }).setOrigin(0.5);

        //  Apply Phaser 4's built-in Bloom effect to the main camera!
        const [ bloom ] = Phaser.Actions.AddEffectBloom(this.cameras.main, {
            blendAmount: this.blendAmount,
            blurRadius: this.blurStrength
        });
        this.bloom = bloom;

        this.add.text(400, 18, 'Bloom Effect: Threshold + Blur + Additive Blend', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 566, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.updateBloom();

        const toggle = () =>
        {
            this.bloomActive = !this.bloomActive;
            this.bloom.parallelFilters.active = this.bloomActive;
            this.updateBloom();
        };

        this.input.on('pointerdown', toggle);
        this.input.keyboard.on('keydown-SPACE', toggle);
        this.input.keyboard.on('keydown-LEFT', () =>
        {
            this.blendAmount = Phaser.Math.Clamp(this.blendAmount - 0.3, 0, 3.5);
            this.updateBloom();
        });
        this.input.keyboard.on('keydown-RIGHT', () =>
        {
            this.blendAmount = Phaser.Math.Clamp(this.blendAmount + 0.3, 0, 3.5);
            this.updateBloom();
        });
        this.input.keyboard.on('keydown-UP', () =>
        {
            this.blurStrength = Phaser.Math.Clamp(this.blurStrength + 0.5, 0.5, 5);
            this.updateBloom();
        });
        this.input.keyboard.on('keydown-DOWN', () =>
        {
            this.blurStrength = Phaser.Math.Clamp(this.blurStrength - 0.5, 0.5, 5);
            this.updateBloom();
        });
    }

    updateBloom ()
    {
        this.bloom.parallelFilters.blend.amount = this.blendAmount;
        this.bloom.blur.strength = this.blurStrength;
        this.statusText.setText(
            `Bloom: ${this.bloomActive ? 'ON' : 'OFF'}  |  Amount: ${this.blendAmount.toFixed(1)} (L/R)  |  Blur: ${this.blurStrength.toFixed(1)} (U/D)  |  Click/SPACE: toggle`
        );
    }

    update (time)
    {
        const t = time * 0.0014;

        const g = this.ring;
        g.clear();
        g.lineStyle(4, 0x38bdf8, 0.9);
        g.strokeCircle(400, 300, 130 + Math.sin(t * 2) * 8);
        g.lineStyle(3, 0xf472b6, 0.85);
        g.strokeCircle(400, 300, 205 + Math.cos(t * 1.6) * 8);

        for (let i = 0; i < this.orbs.length; i++)
        {
            const o = this.orbs[i];
            const dir = (i % 2 === 0) ? 1 : -1;
            const a = o.phase + t * dir;
            o.sprite.x = 400 + Math.cos(a) * o.radius;
            o.sprite.y = 300 + Math.sin(a) * o.radius;
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#070b14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

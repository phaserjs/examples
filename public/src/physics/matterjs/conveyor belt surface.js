class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Matter.js Conveyor Belts (collisionactive Surface Drive)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Three alternating static conveyor belts carrying crates down a factory chute
        this.belts = [
            this.createBelt(270, 190, 420, 1),
            this.createBelt(520, 330, 420, -1),
            this.createBelt(280, 470, 440, 1)
        ];

        //  Apply horizontal velocity to any dynamic body resting on a belt
        this.matter.world.on('collisionactive', (event) =>
        {
            for (const pair of event.pairs)
            {
                const a = pair.bodyA;
                const b = pair.bodyB;

                const belt = a.label === 'conveyor' ? a : (b.label === 'conveyor' ? b : null);
                const cargo = belt === a ? b : a;

                if (belt && !cargo.isStatic)
                {
                    const dir = belt.gameObject.getData('dir');
                    this.matter.body.setVelocity(cargo, { x: dir * 3.4, y: cargo.velocity.y });
                }
            }
        });

        this.crates = [];
        this.spawnCrate(140, 110);
        this.spawnCrate(260, 110);
        this.spawnCrate(560, 240);

        this.time.addEvent({
            delay: 1400,
            loop: true,
            callback: () =>
            {
                if (this.crates.length < 10)
                {
                    this.spawnCrate(120, 100);
                }
            }
        });

        this.input.on('pointerdown', (p) => this.spawnCrate(p.x, p.y));

        this.add.text(400, 566, 'Click anywhere to drop another crate onto the moving factory conveyors', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffdd88'
        }).setOrigin(0.5);
    }

    createBelt (x, y, width, dir)
    {
        const rect = this.add.rectangle(x, y, width, 24, 0x334155).setStrokeStyle(3, dir > 0 ? 0x38bdf8 : 0xf59e0b);
        const body = this.matter.add.gameObject(rect, {
            isStatic: true,
            label: 'conveyor',
            friction: 0.4
        });
        body.setData('dir', dir);

        const chevron = this.add.text(x, y, dir > 0 ? '>>>   >>>   >>>   >>>' : '<<<   <<<   <<<   <<<', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: dir > 0 ? '#7dd3fc' : '#fcd34d'
        }).setOrigin(0.5);

        return { body, chevron, dir };
    }

    spawnCrate (x, y)
    {
        const c = this.matter.add.image(x, y, 'crate', null, {
            restitution: 0.15,
            friction: 0.5
        }).setScale(1.3);
        this.crates.push(c);
    }

    update ()
    {
        for (let i = this.crates.length - 1; i >= 0; i--)
        {
            const c = this.crates[i];
            if (c.y > 640 || c.x > 850 || c.x < -50)
            {
                c.destroy();
                this.crates.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 }
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

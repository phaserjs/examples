//  A pile of bodies in a box, so there are many active collision pairs every step.
//  Shows how long the Matter World takes to update each frame, and counts the collision
//  events received through each of the ways you can listen for them.
//  Press up or down to change the number of bodies.

class Example extends Phaser.Scene
{
    init (data)
    {
        this.count = data.count || 800;
        this.samples = [];
        this.counts = { worldStart: 0, worldActive: 0, gameObjectCollide: 0, bodyEvent: 0, callback: 0 };
    }

    create ()
    {
        const world = this.matter.world;

        world.setBounds(0, 0, 800, 600);

        //  Replace the World update listener with one that times it
        this.events.off('update', world.update, world);

        const timedUpdate = (time, delta) =>
        {
            const start = performance.now();

            world.update(time, delta);

            this.samples.push(performance.now() - start);
        };

        this.events.on('update', timedUpdate);

        this.events.once('shutdown', () => this.events.off('update', timedUpdate));

        const counts = this.counts;

        world.on('collisionstart', () => counts.worldStart++);
        world.on('collisionactive', () => counts.worldActive++);

        for (let i = 0; i < this.count; i++)
        {
            const box = this.add.rectangle(Phaser.Math.Between(20, 780), Phaser.Math.Between(20, 400), 12, 12, 0x66ccff);

            this.matter.add.gameObject(box);

            //  A few of them listen in each of the different ways
            if (i % 50 === 0)
            {
                box.on('collide', () => counts.gameObjectCollide++);

                Phaser.Physics.Matter.Matter.Events.on(box.body, 'onCollide', () => counts.bodyEvent++);

                box.setOnCollide(() => counts.callback++);
            }
        }

        this.text = this.add.text(10, 10, '', { backgroundColor: '#000000' });

        this.input.keyboard.on('keydown-UP', () => this.scene.restart({ count: this.count * 2 }));
        this.input.keyboard.on('keydown-DOWN', () => this.scene.restart({ count: Math.max(100, this.count / 2) }));
    }

    getMean ()
    {
        const samples = this.samples.slice(30);

        return (samples.length) ? samples.reduce((a, b) => a + b, 0) / samples.length : 0;
    }

    update ()
    {
        if (this.samples.length % 30 === 0)
        {
            this.text.setText([
                `${this.count} bodies, World update ${this.getMean().toFixed(3)} ms per frame (press up or down)`,
                JSON.stringify(this.counts)
            ]);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);

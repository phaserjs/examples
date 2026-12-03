//  #4963: The Matter debug outline of a concave body made with PhysicsEditor should match it.
//  PhysicsEditor splits a concave shape into convex parts, and the edges shared by two parts
//  are internal, so they aren't drawn. The last edge of a part, back to its first vertex,
//  was missing from the outline whenever the part had an internal edge.
//  Press I to show the internal edges, and F to fill the parts.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('sheet', 'assets/physics/fruit-sprites.png', 'assets/physics/fruit-sprites.json');
        this.load.json('shapes', 'assets/physics/fruit-shapes.json');
    }

    create ()
    {
        const shapes = this.cache.json.get('shapes');

        this.matter.world.setGravity(0, 0);

        this.matter.add.sprite(150, 180, 'sheet', 'banana', { shape: shapes.banana }).setAlpha(0.4);
        this.matter.add.sprite(420, 180, 'sheet', 'cherries', { shape: shapes.cherries }).setAlpha(0.4);
        this.matter.add.sprite(150, 420, 'sheet', 'crate', { shape: shapes.crate }).setAlpha(0.4);
        this.matter.add.sprite(300, 640, 'sheet', 'ground', { shape: shapes.ground }).setAlpha(0.4);

        const debug = this.matter.world.debugConfig;

        this.input.keyboard.on('keydown-I', () =>
        {
            debug.showInternalEdges = !debug.showInternalEdges;
        });

        this.input.keyboard.on('keydown-F', () =>
        {
            debug.renderFill = !debug.renderFill;
        });

        this.add.text(10, 10, 'I: toggle internal edges\nF: toggle fill', { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'phaser-example',
    width: 600,
    height: 800,
    backgroundColor: '#204060',
    scene: Example,
    physics: {
        default: 'matter',
        matter: {
            debug: {
                lineThickness: 2
            }
        }
    }
};

const game = new Phaser.Game(config);

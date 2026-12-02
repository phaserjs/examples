class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Interactive Particle Gravity Well Attractor', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const emitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'yellow' ],
            x: { min: 150, max: 650 },
            y: 110,
            lifespan: 4500,
            frequency: 16,
            quantity: 3,
            speed: { min: 110, max: 180 },
            angle: { min: 70, max: 110 },
            scale: { start: 0.48, end: 0.06 },
            blendMode: 'ADD'
        });

        //  Create a gravity well that pulls particles into orbital trajectories
        this.well = emitter.createGravityWell({
            x: 400,
            y: 320,
            power: 7.5,
            epsilon: 110,
            gravity: 95
        });

        //  Visual marker showing the gravity well center
        this.wellRing = this.add.circle(400, 330, 26, 0x66ccff, 0.25).setStrokeStyle(3, 0x99eeff);

        this.input.on('pointermove', (pointer) =>
        {
            this.well.x = pointer.x;
            this.well.y = pointer.y;
            this.wellRing.setPosition(pointer.x, pointer.y);
        });

        this.add.text(400, 560, 'Move pointer to drag the GravityWell attractor — particles bend & orbit around it', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#bbddff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090414',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

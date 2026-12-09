//  A Particle Emitter made with speed, scale or color now reads speedX and speedY, scaleX and scaleY, or tint
//  in a config given to it later with setConfig. setParticleSpeed and setParticleScale, given two different
//  values after a config with speed or scale, now use the second value.
//  Before the fix, the speedX and speedY particles didn't move, the scaleX and scaleY particles had a scale of 1,
//  the tint particles weren't blue, and the second value of setParticleSpeed and setParticleScale was ignored.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        const flow = { frame: 'white', lifespan: 1500, frequency: 150 };

        const speed = this.add.particles(100, 400, 'flares', { ...flow, speed: 200, scale: 0.2 });

        speed.setConfig({ ...flow, speedX: 100, speedY: -100, scale: 0.2 });

        const scale = this.add.particles(250, 400, 'flares', { ...flow, scale: 0.5, speed: 40 });

        scale.setConfig({ ...flow, scaleX: 0.5, scaleY: 0.1, speed: 40 });

        const tint = this.add.particles(400, 400, 'flares', { ...flow, color: [ 0xff0000, 0xffff00 ], scale: 0.3, speed: 40 });

        tint.setConfig({ ...flow, tint: 0x4040ff, scale: 0.3, speed: 40 });

        const setSpeed = this.add.particles(550, 400, 'flares', { ...flow, speed: 50, angle: 270, scale: 0.2 });

        setSpeed.setParticleSpeed(50, 150);

        const setScale = this.add.particles(700, 400, 'flares', { ...flow, scale: 0.3, speed: 40 });

        setScale.setParticleScale(0.1, 0.5);

        const label = (x, text) => this.add.text(x, 470, text, { fontFamily: 'Courier', fontSize: '13px', align: 'center' }).setOrigin(0.5, 0);

        label(100, 'speed, then\nspeedX speedY');
        label(250, 'scale, then\nscaleX scaleY');
        label(400, 'color, then\ntint');
        label(550, 'speed, then\nsetParticleSpeed\n(50, 150)');
        label(700, 'scale, then\nsetParticleScale\n(0.1, 0.5)');

        //  Emit one particle from each, and measure it
        const s = speed.emitParticle(1);
        const c = scale.emitParticle(1);
        const t = tint.emitParticle(1);
        const v = setSpeed.emitParticle(1);
        const p = setScale.emitParticle(1);

        const checks = [
            { label: 'speedX 100, speedY -100 after speed', pass: s.velocityX === 100 && s.velocityY === -100 },
            { label: 'scaleX 0.5, scaleY 0.1 after scale', pass: c.scaleX === 0.5 && c.scaleY === 0.1 },
            { label: 'tint 0x4040ff after color', pass: t.tint === 0x4040ff },
            { label: 'setParticleSpeed(50, 150) moves up at 150', pass: Math.round(v.velocityY) === -150 },
            { label: 'setParticleScale(0.1, 0.5) gives scaleY 0.5', pass: p.scaleX === 0.1 && p.scaleY === 0.5 }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

//  A play config now works as its docs say. Its duration sets how long the animation plays for, unless it gives
//  a frameRate as well, which wins. Its key can be an Animation instance. And setProgress() with no value goes to
//  the first frame of playback, which is the last frame when playing in reverse.
//  Before the fix, play({ key, duration: 3600 }) played at the 10 fps of the animation, play({ key: animation })
//  warned 'Missing animation: [object Object]' and played nothing, and setProgress() in reverse went to frame 1.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('mummy', 'assets/animations/mummy37x45.png', { frameWidth: 37, frameHeight: 45 });
    }

    create ()
    {
        //  18 frames at 10 fps, so it plays for 1800 ms
        const walk = this.anims.create({
            key: 'walk',
            frames: this.anims.generateFrameNumbers('mummy'),
            frameRate: 10,
            repeat: -1
        });

        const label = (x, text) => this.add.text(x, 400, text, { fontFamily: 'Courier', fontSize: '14px', align: 'center' }).setOrigin(0.5, 0);

        const slow = this.add.sprite(130, 320, 'mummy').setScale(3).play({ key: 'walk', duration: 3600 });
        label(130, 'duration 3600');

        const both = this.add.sprite(310, 320, 'mummy').setScale(3).play({ key: 'walk', duration: 3600, frameRate: 30 });
        label(310, 'duration 3600\nframeRate 30');

        const byInstance = this.add.sprite(490, 320, 'mummy').setScale(3).play({ key: walk, frameRate: 20 });
        label(490, 'key: walk\nframeRate 20');

        const reversed = this.add.sprite(670, 320, 'mummy').setScale(3).playReverse('walk');
        label(670, 'playReverse\nsetProgress()');

        reversed.anims.nextFrame();
        reversed.anims.nextFrame();
        reversed.anims.setProgress();

        const checks = [
            { label: 'duration 3600 plays for 3600 ms, 200 ms a frame', pass: slow.anims.duration === 3600 && slow.anims.msPerFrame === 200 },
            { label: 'frameRate 30 wins over duration 3600', pass: both.anims.frameRate === 30 && both.anims.duration === 600 },
            { label: 'key: walk (an Animation) plays it', pass: byInstance.anims.isPlaying && byInstance.anims.currentAnim === walk },
            { label: 'key: walk (an Animation) plays at frameRate 20', pass: byInstance.anims.frameRate === 20 },
            { label: 'setProgress() in reverse goes to the last frame, 18', pass: reversed.anims.currentFrame.index === 18 },
            { label: 'the animation itself still plays for 1800 ms', pass: walk.duration === 1800 }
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

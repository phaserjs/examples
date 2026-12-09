//  Four filter fixes.
//  CombineColorMatrix.setupAlphaTransfer now returns the filter. Before, it returned nothing, so a chained call threw.
//  setTexture() with no argument now sets the __WHITE texture on the Blend, Displacement and Mask filters, as their
//  docs say. Before, it did nothing, and the filter kept the texture it had.
//  NormalTools now reads a ratioVector given as a Vector3, the documented type. Before, it became 0, 0, 0.
//  A radius of 0 for PanoramaBlur, and a ratioRadius of 0 for NormalTools, are now used. Before, they became 1.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const errors = [];

        const attempt = (name, fn) =>
        {
            try
            {
                return fn();
            }
            catch (error)
            {
                errors.push(`${name} threw: ${error.message}`);
            }
        };

        const image = this.add.image(400, 480, 'mushroom').setScale(2).enableFilters();
        const filters = image.filters.internal;
        const white = this.textures.getFrame('__WHITE').glTexture;
        const mushroom = this.textures.getFrame('mushroom').glTexture;

        //  Each filter is turned off once it has been checked, so the mushroom is drawn as it is
        const combine = filters.addCombineColorMatrix('mushroom');
        const fromSetup = attempt('setupAlphaTransfer', () => combine.setupAlphaTransfer(true, false));

        attempt('chained setupAlphaTransfer', () => combine.setupAlphaTransfer(true, false).setActive(false));

        const blend = filters.addBlend('mushroom').setActive(false);
        const blendBefore = blend.glTexture;

        blend.setTexture();

        const displacement = filters.addDisplacement('mushroom').setActive(false);
        const displacementBefore = displacement.glTexture;

        displacement.setTexture();

        const mask = filters.addMask('mushroom').setActive(false);
        const maskBefore = mask.glTexture;

        mask.setTexture();

        const normals = filters.addNormalTools({ ratioVector: new Phaser.Math.Vector3(1, 0.5, 0.25), ratioRadius: 0 }).setActive(false);
        const normalsArray = filters.addNormalTools({ ratioVector: [ 0, 1, 0 ] }).setActive(false);
        const panorama = filters.addPanoramaBlur({ radius: 0 }).setActive(false);

        const checks = [
            { label: 'setupAlphaTransfer returned the filter', pass: fromSetup === combine },
            { label: 'a call chained on setupAlphaTransfer ran', pass: combine.active === false },
            { label: 'Blend setTexture() set __WHITE', pass: blendBefore === mushroom && blend.glTexture === white },
            { label: 'Displacement setTexture() set __WHITE', pass: displacementBefore === mushroom && displacement.glTexture === white },
            { label: 'Mask setTexture() set __WHITE', pass: maskBefore === mushroom && mask.glTexture === white },
            { label: 'NormalTools read a Vector3 ratioVector', pass: normals.ratioVector.x === 1 && normals.ratioVector.y === 0.5 && normals.ratioVector.z === 0.25 },
            { label: 'NormalTools read an array ratioVector', pass: normalsArray.ratioVector.x === 0 && normalsArray.ratioVector.y === 1 && normalsArray.ratioVector.z === 0 },
            { label: 'NormalTools ratioRadius 0 is 0', pass: normals.ratioRadius === 0 },
            { label: 'PanoramaBlur radius 0 is 0', pass: panorama.radius === 0 }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(errors);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

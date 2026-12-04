class Example extends Phaser.Scene
{
    lightFilters = [];

    preload ()
    {
        this.load.image('orb-n', 'assets/normal-maps/orb-256.png');
        this.load.image('env', 'assets/panorama-360/KPNO-Drone-360-2-CC2-by-NOIRLab.jpg');
    }

    create ()
    {
        this.add.text(400, 18, 'PanoramaBlur: Pre-Filtered Environment Roughness Spheres', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'PanoramaBlur convolves a 360° sky map to simulate Mirror, Satin, and Matte PBR reflections', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Pre-render 2 blurred environment maps using PanoramaBlur (low sample count for fast startup).
        const envSource = this.add.image(0, 0, 'env').setOrigin(0);
        const envW = envSource.width;
        const envH = envSource.height;
        const panoBlur = envSource.enableFilters().filters.internal.addPanoramaBlur({
            samplesX: 24,
            samplesY: 12,
            radius: 0.2,
            power: 1.4
        });

        const satinTex = this.textures.addDynamicTexture('env-satin', envW, envH);
        satinTex.draw(envSource).render();

        panoBlur.radius = 0.75;
        panoBlur.power = 1.8;
        const matteTex = this.textures.addDynamicTexture('env-matte', envW, envH);
        matteTex.draw(envSource).render();

        envSource.destroy();

        //  Build a crisp circular mask sprite texture for our 3 reflective spheres.
        const rect = this.add.rectangle(0, 0, 256, 256, 0xffffff);
        rect.enableFilters().filters.internal.addMask('orb-n');
        const sphereTex = this.textures.addDynamicTexture('sphereBase', 256, 256);
        sphereTex.draw(rect, 128, 128).render();
        rect.destroy();

        const specs = [
            { x: 155, key: 'env', title: 'MIRROR CHROME', sub: 'Raw 360° Map\n(radius: 0)', hex: '#38bdf8' },
            { x: 400, key: 'env-satin', title: 'BRUSHED SATIN', sub: 'PanoramaBlur\n(radius: 0.20)', hex: '#4ade80' },
            { x: 645, key: 'env-matte', title: 'MATTE DIFFUSE', sub: 'PanoramaBlur\n(radius: 0.75)', hex: '#fbbf24' }
        ];

        for (const s of specs)
        {
            //  Small blurred environment preview strip above each sphere.
            this.add.image(s.x, 146, s.key).setDisplaySize(200, 100);
            this.add.rectangle(s.x, 146, 200, 100).setStrokeStyle(1.5, 0x334766);

            const sphere = this.add.image(s.x, 344, 'sphereBase').setScale(0.82);
            const imgLight = sphere.enableFilters().filters.internal.addImageLight({
                environmentMap: s.key,
                normalMap: 'orb-n'
            });
            this.lightFilters.push(imgLight);

            this.add.text(s.x, 476, s.title, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: s.hex
            }).setOrigin(0.5);

            this.add.text(s.x, 512, s.sub, {
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#9bb3cc',
                align: 'center'
            }).setOrigin(0.5);
        }

        this.add.text(400, 568, 'Pre-blur once into DynamicTextures for silky 60fps environment lighting', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const yaw = time * 0.0005;
        for (const f of this.lightFilters)
        {
            f.viewMatrix.identity().rotateY(yaw);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);

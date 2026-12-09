import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector2, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { createD20 } from './d20';
const BASE_URL = import.meta.env.BASE_URL || '/';
const MAX_LIGHTS = 8;

class Renderer {
    constructor(canvas, engine, material_callback, ground_mesh_callback) {
        this.canvas = canvas;
        this.engine = engine;
        this.scenes = [
            this.makeSceneEntry(new Color4(0.10, 0.10, 0.10, 1.0), new Color3(0.20, 0.20, 0.20)),
            this.makeSceneEntry(new Color4(0.18, 0.08, 0.10, 1.0), new Color3(0.20, 0.12, 0.10)),
            this.makeSceneEntry(new Color4(0.02, 0.02, 0.08, 1.0), new Color3(0.08, 0.08, 0.18))
        ];
        this.active_scene = 0;
        this.active_light = 0;
        this.shading_alg = 'gouraud';

        this.scenes.forEach((scene, idx) => {
            scene.materials = material_callback(scene.scene);
            scene.ground_mesh = ground_mesh_callback(scene.scene, scene.ground_subdivisions);
            this['createScene' + idx](idx);
        });

        this.scenes[this.active_scene].camera.attachControl(this.canvas, true);
        this.setupKeyboardControls();
    }

    makeSceneEntry(background_color, ambient) {
        return {
            scene: new Scene(this.engine),
            background_color: background_color,
            materials: null,
            ground_subdivisions: [50, 50],
            ground_mesh: null,
            camera: null,
            ambient: ambient,
            lights: [],
            models: []
        };
    }

    initScene(scene_idx, camera_position, camera_target, ground_color) {
        const cs = this.scenes[scene_idx];
        const scene = cs.scene;

        // Set scene-wide / environment values
        scene.clearColor = cs.background_color;
        scene.ambientColor = cs.ambient;
        scene.useRightHandedSystem = true;

        // Create camera
        cs.camera = new UniversalCamera('camera', camera_position, scene);
        cs.camera.setTarget(camera_target);
        cs.camera.upVector = new Vector3(0.0, 1.0, 0.0);
        cs.camera.fov = 35.0 * (Math.PI / 180);
        cs.camera.minZ = 0.1;
        cs.camera.maxZ = 100.0;

        const textures = {
            white: RawTexture.CreateRGBTexture(new Uint8Array([255, 255, 255]), 1, 1, scene),
            d20: new Texture(BASE_URL + 'textures/d20.png', scene),
            silly_cat: new Texture(BASE_URL + 'textures/silly_cat.png', scene),
            hi: new Texture(BASE_URL + 'textures/hi.png', scene)
        };

        // Create ground mesh
        cs.ground_mesh.scaling = new Vector3(20.0, 1.0, 20.0);
        cs.ground_mesh.metadata = {
            mat_color: ground_color,
            mat_texture: textures.white,
            mat_specular: new Color3(0.0, 0.0, 0.0),
            mat_shininess: 1,
            texture_scale: new Vector2(1.0, 1.0),
            height_scalar: 1.0,
            heightmap: new Texture(BASE_URL + 'heightmaps/default.png', scene)
        };
        cs.ground_mesh.material = cs.materials['ground_' + this.shading_alg];

        // Animation function - called before each frame gets rendered
        scene.onBeforeRenderObservable.add(() => {
            // update models and lights here (if needed)
            // ...

            // update uniforms in shader programs
            this.updateShaderUniforms(scene_idx, cs.materials['illum_' + this.shading_alg]);
            this.updateShaderUniforms(scene_idx, cs.materials['ground_' + this.shading_alg]);
        });

        return textures;
    }

    addModel(scene_idx, mesh, opts) {
        const cs = this.scenes[scene_idx];
        mesh.position = opts.position;
        mesh.scaling = opts.scaling || new Vector3(1.0, 1.0, 1.0);
        mesh.metadata = {
            mat_color: opts.color,
            mat_texture: opts.texture,
            mat_specular: opts.specular,
            mat_shininess: opts.shininess,
            texture_scale: opts.texture_scale || new Vector2(1.0, 1.0)
        };
        mesh.material = cs.materials['illum_' + this.shading_alg];
        cs.models.push(mesh);
        return mesh;
    }

    addLight(scene_idx, position, color = new Color3(1.0, 1.0, 1.0)) {
        const current_scene = this.scenes[scene_idx];
        if (current_scene.lights.length >= MAX_LIGHTS) {
            return null;
        }
        const light = new PointLight('light' + current_scene.lights.length, position, current_scene.scene);
        light.diffuse = color;
        light.specular = color;
        current_scene.lights.push(light);
        return light;
    }

    createScene0(scene_idx) {
        const scene = this.scenes[scene_idx].scene;
        const tex = this.initScene(scene_idx, new Vector3(0.0, 1.8, 10.0), new Vector3(0.0, 1.8, 0.0),
                                   new Color3(0.10, 0.65, 0.15));

        // Create point light sources
        this.addLight(scene_idx, new Vector3(1.0, 1.0, 5.0));
        this.addLight(scene_idx, new Vector3(0.0, 3.0, 0.0));
        this.addLight(scene_idx, new Vector3(-4.0, 2.0, 3.0), new Color3(1.0, 0.4, 0.3));
        this.addLight(scene_idx, new Vector3(4.0, 2.0, -2.0), new Color3(0.3, 0.5, 1.0));

        // Create other models
        this.addModel(scene_idx, CreateSphere('sphere0', {segments: 32}, scene), {
            position: new Vector3(1.0, 0.5, 3.0),
            color: new Color3(0.10, 0.35, 0.88), texture: tex.white,
            specular: new Color3(0.8, 0.8, 0.8), shininess: 16
        });

        this.addModel(scene_idx, CreateBox('box0', {width: 2, height: 1, depth: 1}, scene), {
            position: new Vector3(-1.0, 0.5, 2.0),
            color: new Color3(0.75, 0.15, 0.05), texture: tex.white,
            specular: new Color3(0.4, 0.4, 0.4), shininess: 4
        });

        this.addModel(scene_idx, createD20('d20_0', scene, 0.6), {
            position: new Vector3(3.0, 0.6, 2.0),
            color: new Color3(1.0, 1.0, 1.0), texture: tex.d20,
            specular: new Color3(0.6, 0.6, 0.6), shininess: 32
        });

        this.addModel(scene_idx, createD20('d20_1', scene, 0.6), {
            position: new Vector3(-3.3, 0.4, 3.5),
            scaling: new Vector3(1.4, 0.6, 1.0),
            color: new Color3(1.0, 0.8, 0.2), texture: tex.d20,
            specular: new Color3(0.6, 0.6, 0.6), shininess: 32
        });
    }

    createScene1(scene_idx) {
        const scene = this.scenes[scene_idx].scene;
        const tex = this.initScene(scene_idx, new Vector3(0.0, 2.5, 9.0), new Vector3(0.0, 1.0, 0.0),
                                   new Color3(0.75, 0.55, 0.30));

        // Create point light sources
        this.addLight(scene_idx, new Vector3(-5.0, 2.0, 3.0), new Color3(1.0, 0.5, 0.1));
        this.addLight(scene_idx, new Vector3(5.0, 3.0, 2.0), new Color3(0.8, 0.2, 0.8));
        this.addLight(scene_idx, new Vector3(0.0, 6.0, 6.0), new Color3(0.35, 0.35, 0.35));

        // Create other models
        this.addModel(scene_idx, CreateSphere('sphere1', {segments: 32}, scene), {
            position: new Vector3(-2.5, 0.9, 2.0),
            scaling: new Vector3(0.8, 1.8, 0.8),
            color: new Color3(0.2, 0.8, 0.7), texture: tex.white,
            specular: new Color3(0.9, 0.9, 0.9), shininess: 64
        });

        this.addModel(scene_idx, CreateBox('pillar1', {size: 1}, scene), {
            position: new Vector3(0.0, 1.25, 1.0),
            scaling: new Vector3(0.6, 2.5, 0.6),
            color: new Color3(0.9, 0.85, 0.2), texture: tex.white,
            specular: new Color3(0.3, 0.3, 0.3), shininess: 8
        });

        this.addModel(scene_idx, createD20('d20_2', scene, 0.6), {
            position: new Vector3(2.5, 0.36, 3.0),
            scaling: new Vector3(1.8, 0.6, 0.9),
            color: new Color3(1.0, 1.0, 1.0), texture: tex.d20,
            specular: new Color3(0.5, 0.5, 0.5), shininess: 32
        });

        this.addModel(scene_idx, createD20('d20_3', scene, 0.6), {
            position: new Vector3(-0.8, 0.96, 4.5),
            scaling: new Vector3(1.0, 1.6, 1.0),
            color: new Color3(0.4, 0.6, 1.0), texture: tex.d20,
            specular: new Color3(0.6, 0.6, 0.6), shininess: 32
        });
    }

        createScene2(scene_idx) {
        const scene = this.scenes[scene_idx].scene;
        const tex = this.initScene(scene_idx, new Vector3(0.0, 3.0, 8.0), new Vector3(0.0, 0.8, 1.5),
                                   new Color3(0.8, 0.8, 0.8));

        // Create point light sources
        this.addLight(scene_idx, new Vector3(-4.0, 2.0, 2.0), new Color3(1.0, 0.1, 0.1));
        this.addLight(scene_idx, new Vector3(4.0, 2.0, 2.0), new Color3(0.1, 1.0, 0.1));
        this.addLight(scene_idx, new Vector3(0.0, 2.0, -2.0), new Color3(0.2, 0.2, 1.0));
        this.addLight(scene_idx, new Vector3(0.0, 4.0, 5.0), new Color3(0.6, 0.6, 0.2));
        this.addLight(scene_idx, new Vector3(-2.0, 1.0, 5.0), new Color3(0.0, 0.5, 0.5));

        // Create other models
        this.addModel(scene_idx, CreateBox('platform2', {size: 1}, scene), {
            position: new Vector3(0.0, 0.15, 1.5),
            scaling: new Vector3(4.5, 0.3, 2.0),
            color: new Color3(0.9, 0.9, 0.9), texture: tex.white,
            specular: new Color3(0.6, 0.6, 0.6), shininess: 32
        });

        this.addModel(scene_idx, createD20('d20_4', scene, 0.7), {
            position: new Vector3(-1.1, 0.99, 1.5),
            color: new Color3(1.0, 1.0, 1.0), texture: tex.d20,
            specular: new Color3(0.6, 0.6, 0.6), shininess: 32
        });

        this.addModel(scene_idx, createD20('d20_5', scene, 0.7), {
            position: new Vector3(1.1, 0.99, 1.5),
            color: new Color3(1.0, 0.5, 0.5), texture: tex.d20,
            specular: new Color3(0.6, 0.6, 0.6), shininess: 32
        });

        this.addModel(scene_idx, CreateBox('box2', {size: 1.5}, scene), {
            position: new Vector3(0.0, 1.0, -0.5),
            color: new Color3(1.0, 1.0, 1.0),
            texture: tex.silly_cat,
            specular: new Color3(0.6, 0.6, 0.6),
            shininess: 32
        });

        //This is inside the silly_cat cube
        this.addModel(scene_idx, CreateBox('box2', {size: 1.45}, scene), {
            position: new Vector3(0.0, 1.0, -0.5),
            color: new Color3(1.0, 1.0, 1.0),
            texture: tex.hi,
            specular: new Color3(0.6, 0.6, 0.6),
            shininess: 32
        });
    }

    updateShaderUniforms(scene_idx, shader) {
        let current_scene = this.scenes[scene_idx];
        shader.setVector3('camera_position', current_scene.camera.position);
        shader.setColor3('ambient', current_scene.scene.ambientColor);
        const lights = current_scene.lights.slice(0, MAX_LIGHTS);
        shader.setInt('num_lights', lights.length);
        let light_positions = [];
        let light_colors = [];
        lights.forEach((light) => {
            light_positions.push(light.position.x, light.position.y, light.position.z);
            light_colors.push(light.diffuse);
        });
        shader.setArray3('light_positions', light_positions);
        shader.setColor3Array('light_colors', light_colors);
    }

    getActiveScene() {
        return this.scenes[this.active_scene].scene;
    }

    setActiveScene(idx) {
        this.scenes[this.active_scene].camera.detachControl(this.canvas);
        this.active_scene = idx;
        this.active_light = 0;
        this.scenes[idx].camera.attachControl(this.canvas, true);
    }

    setShadingAlgorithm(algorithm) {
        this.shading_alg = algorithm;

        this.scenes.forEach((scene) => {
            let materials = scene.materials;
            let ground_mesh = scene.ground_mesh;

            ground_mesh.material = materials['ground_' + this.shading_alg];
            scene.models.forEach((model) => {
                model.material = materials['illum_' + this.shading_alg];
            });
        });
    }

    setHeightScale(scale) {
        this.scenes.forEach((scene) => {
            let ground_mesh = scene.ground_mesh;
            ground_mesh.metadata.height_scalar = scale;
        });
    }

    setActiveLight(idx) {
        this.active_light = idx;
    }

    setupKeyboardControls() {
        const step = 0.1;
        window.addEventListener('keydown', (event) => {
            const scene = this.scenes[this.active_scene];
            const light = scene.lights[this.active_light];
            if (!light) return;

            switch (event.key.toLowerCase()) {
                case 'a': light.position.x -= step; break;
                case 'd': light.position.x += step; break;
                case 'f': light.position.y -= step; break;
                case 'r': light.position.y += step; break;
                case 'w': light.position.z -= step; break;
                case 's': light.position.z += step; break;
                default: return;
            }
            event.preventDefault();
        });
    }
}

export { Renderer }
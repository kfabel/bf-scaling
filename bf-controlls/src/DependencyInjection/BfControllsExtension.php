<?php
declare(strict_types=1);

namespace BfControlls\DependencyInjection;

use BfControlls\Attribute\AsAdmin;
use Symfony\Component\DependencyInjection\ChildDefinition;
use Symfony\Component\DependencyInjection\ContainerBuilder;
use Symfony\Component\DependencyInjection\Extension\Extension;

class BfControllsExtension extends Extension {

    public function load(array $configs, ContainerBuilder $container): void {
        // Register the attribute for autoconfiguration
        $container->registerAttributeForAutoconfiguration(
            AsAdmin::class,
            static function (ChildDefinition $definition, AsAdmin $attribute): void {
                $definition->addTag('sonata.admin', [
                    'manager_type' => 'orm',
                    'label' => $attribute->label,
                    'group' => $attribute->group,
                    'model_class' => $attribute->entity
                ]);
            }
        );
    }
}
<?php

namespace BfControlls;

use BfControlls\Attribute\AsAdmin;
use Symfony\Bundle\FrameworkBundle\Kernel\MicroKernelTrait;
use Symfony\Component\DependencyInjection\ChildDefinition;
use Symfony\Component\DependencyInjection\ContainerBuilder;
use Symfony\Component\HttpKernel\Kernel as BaseKernel;

class Kernel extends BaseKernel
{
    use MicroKernelTrait;

    protected function build(ContainerBuilder $container): void
    {
        // Register the AsAdmin attribute for autoconfiguration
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

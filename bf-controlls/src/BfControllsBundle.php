<?php
declare(strict_types=1);

namespace BfControlls;

use BfControlls\DependencyInjection\Compiler\AdminCompilerPass;
use Symfony\Component\DependencyInjection\ContainerBuilder;
use Symfony\Component\DependencyInjection\Extension\ExtensionInterface;
use Symfony\Component\HttpKernel\Bundle\AbstractBundle;

class BfControllsBundle extends AbstractBundle {

    public function build(ContainerBuilder $container): void {
        parent::build($container);
    }

    public function getContainerExtension(): ExtensionInterface|null {
        return new DependencyInjection\BfControllsExtension;
    }

    public function getPath(): string {
        // Return the bundle path for proper asset resolution
        return \dirname(__DIR__);
    }

    /**
     * Prevent assets from being installed for this bundle
     * since it's the application itself, not a separate bundle
     */
    public function getPublicDir(): ?string {
        return null;
    }
}
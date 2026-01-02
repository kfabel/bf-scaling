<?php
declare(strict_types=1);

namespace BfControlls\Attribute;

use Attribute;

#[Attribute(Attribute::TARGET_CLASS)]
class AsAdmin {
    
    public function __construct(
        public readonly string $entity,
        public readonly ?string $group = null,
        public readonly ?string $label = null,
        public readonly int $priority = 0,
    ) {
    }
}

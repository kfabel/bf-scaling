<?php
declare(strict_types=1);

namespace BfControlls\Repository;

use BfControlls\Entity\HashTaskConfiguration;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Common\Collections\Collection;
use Doctrine\Persistence\ManagerRegistry;

class HashTaskConfigurationRepository extends ServiceEntityRepository {

    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, HashTaskConfiguration::class);
    }

    public function findUnresolved(int|null $count): array|Collection {
        return $this->findBy(
            criteria: [
                'resolved' => false,
                'status' => null
            ], 
            limit: $count
        );
    }

    public function findResolved(int|null $count): array|Collection {
        return $this->findBy(
            criteria: ['resolved' => false], 
            limit: $count
        );
    }
}
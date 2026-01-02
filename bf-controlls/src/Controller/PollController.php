<?php

namespace BfControlls\Controller;

use BfControlls\Entity\HashTaskConfiguration;
use BfControlls\Repository\HashTaskConfigurationRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class PollController extends AbstractController
{
    #[Route('api/poll', name: 'app_poll')]
    public function index(Request $request, HashTaskConfigurationRepository $taskRepo, EntityManagerInterface $em): JsonResponse
    {

        $test = $request->get('test', true);
        $freeWorkers = $request->get('worker_count', 0);
        $unresolved = $taskRepo->findUnresolved($freeWorkers);

        if(!$test) {
            foreach($unresolved ?? [] as $task) {
                $task->setStatus('processing');
                $em->persist($task);
            }
            $em->flush();
        }

        if(\is_array($unresolved)) $unresolved = new ArrayCollection($unresolved);

        return $this->json([
            'success' => true,
            'data' => $unresolved->map(fn(HashTaskConfiguration $task): array => $task->getPayload())
        ]);
    }
}

<?php

namespace BfControlls\Controller;

use BfControlls\Entity\HashTaskConfiguration;
use BfControlls\Repository\HashTaskConfigurationRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\{Request, Response};
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api')]
final class PollController extends AbstractController
{
    #[Route('/poll', name: 'app_poll')]
    public function poll(Request $request, HashTaskConfigurationRepository $taskRepo, EntityManagerInterface $em): JsonResponse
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
            'test' => $test,
            'data' => $unresolved->map(fn(HashTaskConfiguration $task): array => $task->getPayload())
        ]);
    }

    // #[Route('/pick')]
    // public function pick(Request $request, HashTaskConfigurationRepository $taskRepo, EntityManagerInterface $em): JsonResponse {
    //     $id = $request->get('id', null);

    //     if($id === null) {
    //         return $this->json([
    //             'success' => false,
    //             'message' => 'The task id is missing'
    //         ]);
    //     }


    //     $task = $taskRepo->find($id);
    //     $task->setStatus('processing');

    //     $em->persist($task);
    //     $em->flush();

    //     return $this->json([
    //         'success' => true
    //     ]);
    // }

    #[Route('/finish')]
    public function finish(Request $request, HashTaskConfigurationRepository $taskRepo, EntityManagerInterface $em): JsonResponse {
        $plain = $request->get('plain', null);
        $id = $request->get('id', null);

        if($plain === null || $id === null) {
            return $this->json([
                'success' => false,
                'message' => 'The plaintext or id is missing'
            ]);
        }


        $task = $taskRepo->find($id);
        $task->setCorrectPlain($plain);
        $task->setStatus('resolved');
        $task->setResolved(true);

        $em->persist($task);
        $em->flush();

        return $this->json([
            'success' => true
        ]);
    }

    #[Route(path: '/fail')]
    public function fail(Request $request, HashTaskConfigurationRepository $taskRepo, EntityManagerInterface $em): JsonResponse {
        $id = $request->get('id', null);

        if($id === null) {
            return $this->json([
                'success' => false,
                'message' => 'The task id is missing'
            ]);
        }


        $task = $taskRepo->find($id);
        $task->setStatus(null);

        $em->persist($task);
        $em->flush();

        return $this->json([
            'success' => true
        ]);
    }

    private function addCorsHeaders(Response $response): Response
    {
        $response->headers->set('Access-Control-Allow-Origin', '*');
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
        $response->headers->set('Access-Control-Max-Age', '3600');
        
        return $response;
    }

    protected function json(mixed $data, int $status = 200, array $headers = [], array $context = []): JsonResponse {
        return $this->addCorsHeaders(
            parent::json($data, $status, $headers, $context)
        );
    }

}

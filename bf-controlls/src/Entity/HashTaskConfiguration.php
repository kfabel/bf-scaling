<?php
declare(strict_types=1);
namespace BfControlls\Entity;

use BfControlls\Repository\HashTaskConfigurationRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Ulid;
use Doctrine\DBAL\Types\Types;

#[ORM\Entity(repositoryClass: HashTaskConfigurationRepository::class)]
#[ORM\Table(name: "hash_task")]
#[ORM\Index(
    name: 'idx_resolved', 
    columns: ['resolved']
)]
#[ORM\Index(
    name: 'idx_status',
    columns: ['status']
)]
class HashTaskConfiguration {
    #[ORM\Id]
    #[ORM\Column(type: 'ulid', unique: true)]
    #[ORM\GeneratedValue(strategy: 'CUSTOM')]
    #[ORM\CustomIdGenerator(class: 'doctrine.ulid_generator')]
    private ?Ulid $id = null;

    #[ORM\Column(type: Types::STRING)]
    private string $name;

    #[ORM\Column(type: Types::STRING)]
    private string $email;

    #[ORM\Column(type: Types::STRING)]
    private string $correctHash;


    #[ORM\Column(type: Types::BOOLEAN)]
    private bool $numbers = true;

    #[ORM\Column(type: Types::BOOLEAN)]
    private bool $letters = true;

    #[ORM\Column(type: Types::BOOLEAN)]
    private bool $caps = false;
   
    #[ORM\Column(type: Types::BOOLEAN)]
    private bool $specials = false;

    #[ORM\Column(type: Types::INTEGER)]
    private int $minLength = 1;
   
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    private int|null $maxLength = null;

    #[ORM\Column(type: Types::STRING, nullable: true)]
    private string|null $correctPlain = null;

    #[ORM\Column(type: Types::BOOLEAN, name: 'resolved')]
    private bool $resolved = false;

    #[ORM\Column(type: Types::STRING, nullable: true)]
    private string|null $status = null;

    public function getId(): ?Ulid
    {
        return $this->id;
    }

    public function getCorrectHash(): string {
        return $this->correctHash;
    }

    public function setCorrectHash(string $hash): void {
        $this->correctHash = $hash;
    }

    public function isNumbers(): bool {
        return $this->numbers;
    }

    public function setNumbers(bool $hasNumbers): void {
        $this->numbers = $hasNumbers;
    }

    public function isLetters(): bool {
        return $this->letters;
    }

    public function setLetters(bool $hasLetters): void {
        $this->letters = $hasLetters;
    }

    public function isCaps(): bool {
        return $this->caps;
    }

    public function setCaps(bool $hasCaps): void {
        $this->caps = $hasCaps;
    }

    public function isSpecials(): bool {
        return $this->specials;
    }

    public function setSpecials(bool $hasSpecials): void {
        $this->specials = $hasSpecials;
    }

    public function getCorrectPlain(): string|null {
        return $this->correctPlain;
    }

    public function setCorrectPlain(string|null $plain): void {
        $this->correctPlain = $plain;
    }

    public function isResolved(): bool {
        return $this->resolved;
    }

    public function setResolved(bool $resolved): void {
        $this->resolved = $resolved;
    }


    public function getCharacterConfig(): array {
        $set = [];

        if($this->numbers) $set[] = 'numbers';
        if($this->letters) $set[] = 'letters';
        if($this->caps) $set[] = 'caps';
        if($this->specials) $set[] = 'specials';
        
        return $set;
    }

    public function getCharacterConfigBools(): array {
        return [
            'numbers' => $this->numbers,
            'letters' => $this->letters,
            'caps' => $this->caps,
            'specials' => $this->specials
        ];
    }

    public function setCharacterConfig(array $config): void {
        $values = [
            'numbers' => false,
            'letters' => false,
            'caps' => false,
            'specials' => false
        ];
        foreach($config as $name) {
            $values[$name] = true;
        }

        foreach($values as $name => $value) {
            if(\property_exists($this, $name))
                $this->$name = $value;
            else
                throw new \InvalidArgumentException(
                    \sprintf("The property \"%s\" does not exist in \"%s\"", $name, $this::class)
                );
        }
    }

    public function getLengthConfig() : array {
        return [
            'min' => $this->minLength,
            'max' => $this->maxLength
        ];
    }

    public function setLengthConfig(array $config): void {
         foreach($config as $name => $val) {
            if(\property_exists($this, $name))
                $this->$name = $val;
            else
                throw new \InvalidArgumentException(
                    \sprintf("The property \"%s\" does not exist in \"%s\"", $name, $this::class)
                );
        }
    }


    public function getName(): string {
        return $this->name;
    }

    public function setName(string $name): void {
        $this->name = $name;
    }

    public function getEmail(): string {
        return $this->email;
    }

    public function setEmail(string $email) : void {
        $this->email = $email;
    }

    public function getStatus(): string|null {
        return $this->status;
    }

    public function setStatus(string|null $status) : void {
        $this->status = $status;
    }

    public function getPayload(): array {
        return [
            'id' => $this->getId()->toString(),
            'correctHash' => $this->correctHash,
            'chars' => $this->getCharacterConfigBools(),
            'minLength' => $this->minLength,
            'maxLength' => $this->maxLength
        ];
    }


}
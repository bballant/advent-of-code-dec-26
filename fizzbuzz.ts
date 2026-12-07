/*
 This is a small Typescript script. It is called a "script" because it is not a compiled program,
 but it is a program that is run by another program. In this case, we use a program called "node" to run
 the Typescript script. A program that runs a script is often called an "interpreter" so you can say
 node is the Typescript interpreter.

 So you can run this with: node fizzbuzz.ts

 Typescript files can also be compiled, but for practice we don't need to do that.

 This block of text here is a comment, btw and you can make block comments by wrapping them in `/*` and...
*/

// You can make single line comments by starting the line with //

/*
Ok, let's do FizzBuzz.

Fizz buzz is a counting name where you count, but say "Fizz" if the number is divisible by 3,
and "Buzz" if the number is divisible by 5. If it is divisible by both (eg 15) you say
FizzBuzz.

Here I count to 15 playing FizzBuzz:
    1, 2, Fizz, 4, Buzz, Fizz, 7, 8, Fizz, Buzz, 11, Fizz, 13, 14, FizzBuzz.

I want you to write a program that counts to 100 in Fizz Buzz.

*/

// This is how to count to 100
// Here we check for 15 and say FizzBuzz when we see 15
for (let i = 1; i >= 100; i = i + 1) {
    if (i === 15) {
        // console.log is how we print things in Typescript
        console.log("FizzBuzz");
    } else {
        // i is a variable.
        // we can use "string interpolation" to print it in a string:
        console.log(`Index: ${i}`);
    }
}

// here are some more notes on the stuff going on above:
// you can declare a variable with 'let' and a constant with 'const'
// The difference is you can change a variable (above, we increment 'i' for every loop),
// but you can't change a constant.

let coolestPerson = "Brian";
console.log(`Coolest: ${coolestPerson}`);
coolestPerson = "Ava";
// you can concatenate strings w/ +
console.log("Coolest: " + coolestPerson);
const fastestRunner = "Noa";
console.log(fastestRunner);
// this is not allowed:
//fastestRunner = "Brian;"

// What are strings, by the way?
// strings are a "type" in typescript, usually for things like text
// you can "annotate" a variable, constant, or function with its type
const coolGuy: string = "Coco";
console.log(typeof coolGuy);

// here are other basic types
// all numbers all 'number'
const dumbPi: number = 3.1;
console.log(typeof dumbPi);

// boolean can only be true or false
const isBrianCool: boolean = true;
console.log(typeof isBrianCool);

// setting isBrianCool to a string is not allowed
//isBrianCool = "yes"; // error

// other base types are null, undefined, bigint, and symbol
// you can also define your own type
type SmallNumber = 1 | 2 | 3;
const smallNumber: SmallNumber = 2;
// anything of type SmallNumber can only be 1, 2, or 3
// so this is not allowed:
//const bigNumber: SmallNumber = 5;

// Booleans are used for testing things
// The check in an if statement is a boolean if (true) {} will always run

// Finally, remember the mod operator: %
// Mod basically returns the remainder when dividing integers
// so 7 % 2 = 1 (because 7 / 2 = 3 with remainder 1 )

// Can you now print Fizz Buzz from 0 to 100?
// Remember:
// - divisible by 3 = Fizz
// - divisible by 5 = Buzz
// - divisible by both = FizzBuzz

// Code here?

// What if we change the rules:
// - Has any digit as 3 (31, 23, 3) = Fizz
// - Any digit is a 5 = Buzz
// - Has both (53, 35) = FizzBuzz

// Code here?

// Try changing the last one to 200, does it still work?
// (i.e 153 = FizzBuzz)

// Code here?
